const mongoose = require('mongoose');
const Cohort = require('../models/Cohort');
const Project = require('../models/Project');

const ADMIN_ROLES = ['admin', 'superadmin'];

const ids = (v) =>
  [...new Set((Array.isArray(v) ? v : []).map(String))].filter((i) => mongoose.isValidObjectId(i));

const cleanDetails = (v) =>
  (Array.isArray(v) ? v : [])
    .map((d) => ({
      label: String(d?.label ?? '').trim().slice(0, 40),
      value: String(d?.value ?? '').trim().slice(0, 300),
    }))
    .filter((d) => d.label && d.value)
    .slice(0, 12);

// userId -> membership row of this cohort
const loadMembers = async (cohortId) => {
  const c = await Cohort.findById(cohortId).select('members').lean();
  return new Map((c?.members || []).map((m) => [String(m.user), m]));
};

// admin, staff of the cohort, or the student who created it
const canEdit = (req, p) =>
  ADMIN_ROLES.includes(req.user.role) ||
  (req.cohortRole && req.cohortRole !== 'student') ||
  (req.cohort.podEditOpen === true && String(p.createdBy) === String(req.user._id));

const toRow = (p, map, req) => ({
  id: String(p._id),
  title: p.title,
  description: p.description,
  details: p.details || [],
  members: p.members.map((u) => {
    const m = map.get(String(u._id));
    return {
      userId: String(u._id),
      name: u.name,
      enrollmentNo: u.enrollmentNo || '',
      division: m?.division || '',
      rollNumber: m?.rollNumber || '',
    };
  }),
  staff: p.staff.map((u) => ({
    userId: String(u._id),
    name: u.name,
    role: map.get(String(u._id))?.role || '',
  })),
  canEdit: canEdit(req, p),
  createdAt: p.createdAt,
});

// validates the body against the cohort's real members
const buildFields = (req, map, existing) => {
  const title = String(req.body.title ?? '').trim().slice(0, 150);
  if (!title) return { error: 'Title is required' };

  const isStudent = req.cohortRole === 'student';
  const me = String(req.user._id);

  let members = ids(req.body.members).filter((id) => {
    const m = map.get(id);
    return m && m.role === 'student' && m.status !== 'withdrawn';
  });
  if (isStudent && !members.includes(me)) members.unshift(me);

  // students cannot choose staff; they keep whatever staff the project already has
  const staff = isStudent
    ? (existing?.staff || []).map(String)
    : ids(req.body.staff).filter((id) => {
        const m = map.get(id);
        return m && m.role !== 'student';
      });

  return {
    title,
    description: String(req.body.description ?? '').trim().slice(0, 2000),
    members: members.slice(0, 60),
    staff: staff.slice(0, 20),
    details: cleanDetails(req.body.details),
  };
};

const notFound = (res) => res.status(404).json({ message: 'Not found' });

// pod rules: form open (for students), size between min and max, one pod per student
const podError = async (req, memberIds, selfId) => {
  const { podMin = 1, podMax = 5, podFormOpen } = req.cohort;
  if (req.cohortRole === 'student' && !selfId && podFormOpen === false) return 'The pod form is closed';

  if (memberIds.length < podMin || memberIds.length > podMax) {
    return `A pod needs ${podMin === podMax ? podMin : `${podMin} to ${podMax}`} student${podMax === 1 ? '' : 's'}`;
  }

  const others = await Project.find({
    cohort: req.cohort._id,
    members: { $in: memberIds },
    ...(selfId ? { _id: { $ne: selfId } } : {}),
  })
    .populate('members', 'name')
    .lean();
  if (others.length) {
    const wanted = new Set(memberIds);
    const names = [
      ...new Set(others.flatMap((p) => p.members).filter((u) => wanted.has(String(u._id))).map((u) => u.name)),
    ];
    return `Already in another pod: ${names.join(', ')}`;
  }
  return null;
};

// GET /api/cohorts/:cohortId/projects/people?editing=<projectId>
// students: only classmates who are not in a pod yet (name + roll, no emails)
exports.listPeople = async (req, res) => {
  try {
    const isStudent = req.cohortRole === 'student';
    const editing = mongoose.isValidObjectId(req.query.editing) ? req.query.editing : null;

    const [cohort, pods] = await Promise.all([
      Cohort.findById(req.cohort._id).select('members').populate('members.user', 'name enrollmentNo').lean(),
      Project.find({ cohort: req.cohort._id, ...(editing ? { _id: { $ne: editing } } : {}) })
        .select('members')
        .lean(),
    ]);
    const used = new Set(pods.flatMap((p) => p.members.map(String)));

    const students = cohort.members
      .filter((m) => m.user && m.role === 'student' && m.status !== 'withdrawn' && !used.has(String(m.user._id)))
      .map((m) => ({
        userId: String(m.user._id),
        name: m.user.name,
        division: m.division || '',
        rollNumber: m.rollNumber || '',
        enrollmentNo: isStudent ? '' : m.user.enrollmentNo || '',
      }));
    const staff = isStudent
      ? []
      : cohort.members
          .filter((m) => m.user && m.role !== 'student')
          .map((m) => ({ userId: String(m.user._id), name: m.user.name, role: m.role }));

    res.json({ students, staff });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/cohorts/:cohortId/projects
exports.listProjects = async (req, res) => {
  try {
    const filter = { cohort: req.cohort._id };
    if (req.cohortRole === 'student') filter.members = req.user._id; // students see only their own
    const [rows, map] = await Promise.all([
      Project.find(filter)
        .sort({ createdAt: -1 })
        .populate('members staff', 'name enrollmentNo')
        .lean(),
      loadMembers(req.cohort._id),
    ]);
    res.json({ projects: rows.map((p) => toRow(p, map, req)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/cohorts/:cohortId/projects
exports.createProject = async (req, res) => {
  try {
      if (req.cohortRole === 'student') {
      const token = req.cohort.podFormToken;
      if (!token || req.body.formToken !== token) {
        return res.status(403).json({ message: 'Open the form link shared by your staff to create a pod' });
      }
    }
    const map = await loadMembers(req.cohort._id);
    const f = buildFields(req, map, null);
    if (f.error) return res.status(400).json({ message: f.error });
    const bad = await podError(req, f.members, null);
    if (bad) return res.status(400).json({ message: bad });
    const p = await Project.create({ ...f, cohort: req.cohort._id, createdBy: req.user._id });
    res.status(201).json({ project: { id: String(p._id) } });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PATCH /api/cohorts/:cohortId/projects/:id
exports.updateProject = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const p = await Project.findOne({ _id: req.params.id, cohort: req.cohort._id });
    if (!p) return notFound(res);
    if (!canEdit(req, p)) return res.status(403).json({ message: 'You cannot edit this' });

    const map = await loadMembers(req.cohort._id);
     const f = buildFields(req, map, p);
    if (f.error) return res.status(400).json({ message: f.error });
    const bad = await podError(req, f.members, p._id);
    if (bad) return res.status(400).json({ message: bad });
    p.set(f);
    await p.save();
    res.json({ project: { id: String(p._id) } });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/cohorts/:cohortId/projects/:id
exports.deleteProject = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const p = await Project.findOne({ _id: req.params.id, cohort: req.cohort._id });
    if (!p) return notFound(res);
    if (!canEdit(req, p)) return res.status(403).json({ message: 'You cannot delete this' });
    await p.deleteOne();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};