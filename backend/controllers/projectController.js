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

const EDIT_FLAGS = ['title', 'description', 'members', 'details', 'remove'];

const isStaffUser = (req) =>
  ADMIN_ROLES.includes(req.user.role) || (!!req.cohortRole && req.cohortRole !== 'student');

// the pod's switches as plain booleans (enabled: true / false / null = cohort default)
const publicStudentEdit = (p) => {
  const s = p.studentEdit || {};
  return {
    enabled: typeof s.enabled === 'boolean' ? s.enabled : null,
    title: s.title !== false,
    description: s.description !== false,
    members: s.members !== false,
    details: s.details !== false,
    remove: s.remove === true,
  };
};

// what may THIS student change on THIS pod? (staff are never limited)
const studentRules = (req, p) => {
  const none = { enabled: false, title: false, description: false, members: false, details: false, remove: false };
  const isMine = (p.members || []).some((m) => String(m._id ?? m) === String(req.user._id));
  if (!isMine) return none;
  const s = publicStudentEdit(p);
  const enabled = s.enabled ?? req.cohort.podEditOpen === true;
  return enabled ? { ...s, enabled: true } : none;
};

const canEdit = (req, p) => {
  if (isStaffUser(req)) return true;
  const r = studentRules(req, p);
  return r.enabled && (r.title || r.description || r.members || r.details);
};

const canDelete = (req, p) => isStaffUser(req) || studentRules(req, p).remove;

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
  canDelete: canDelete(req, p),
  rules: isStaffUser(req) ? null : studentRules(req, p), // what a student may change (null for staff)
  studentEdit: isStaffUser(req) ? publicStudentEdit(p) : undefined, // switches, shown to staff only
  createdAt: p.createdAt,
});

// validates the body against the cohort's real members
// validates the body against the cohort's real members.
// A student editing an existing pod: every field staff locked keeps its stored value,
// whatever the request contains.
const buildFields = (req, map, existing) => {
  const isStudent = !isStaffUser(req);
  const rules = isStudent && existing ? studentRules(req, existing) : null; // null = nothing locked
  const allow = (k) => !rules || rules[k];
  const me = String(req.user._id);

  const title = allow('title') ? String(req.body.title ?? '').trim().slice(0, 150) : existing.title;
  if (!title) return { error: 'Title is required' };

  let members;
  if (allow('members')) {
    members = ids(req.body.members).filter((id) => {
      const m = map.get(id);
      return m && m.role === 'student' && m.status !== 'withdrawn';
    });
    if (isStudent && !members.includes(me)) members.unshift(me);
  } else {
    members = (existing.members || []).map(String);
  }

  // students cannot choose staff; they keep whatever staff the project already has
  const staff = isStudent
    ? (existing?.staff || []).map(String)
    : ids(req.body.staff).filter((id) => {
        const m = map.get(id);
        return m && m.role !== 'student';
      });

  return {
    title,
    description: allow('description')
      ? String(req.body.description ?? '').trim().slice(0, 2000)
      : existing.description,
    members: members.slice(0, 60),
    staff: staff.slice(0, 20),
    details: allow('details')
      ? cleanDetails(req.body.details)
      : (existing.details || []).map((d) => ({ label: d.label, value: d.value })),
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
    if (!isStaffUser(req)) {
      // students: allowed while the form is open, and only if they are not in a pod yet
      if (req.cohort.podFormOpen === false) {
        return res.status(403).json({ message: 'The pod form is closed' });
      }
      const already = await Project.exists({ cohort: req.cohort._id, members: req.user._id });
      if (already) return res.status(400).json({ message: 'You are already in a pod' });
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
    if (!canEdit(req, p)) {
      return res.status(403).json({ message: 'Editing is switched off for this pod' });
    }

    const map = await loadMembers(req.cohort._id);
    const f = buildFields(req, map, p);
    if (f.error) return res.status(400).json({ message: f.error });

    // pod size / one-pod-per-student only matter when partners can actually change
    const rules = isStaffUser(req) ? null : studentRules(req, p);
    if (!rules || rules.members) {
      const bad = await podError(req, f.members, p._id);
      if (bad) return res.status(400).json({ message: bad });
    }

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
    if (!canDelete(req, p)) return res.status(403).json({ message: 'Deleting is switched off for this pod' });
    await p.deleteOne();
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/cohorts/:cohortId/projects/:id/permissions   (staff / admin only)
// body: { enabled: true|false|null, title?, description?, members?, details?, remove? }
exports.updatePermissions = async (req, res) => {
  try {
    if (!isStaffUser(req)) return res.status(403).json({ message: 'Only staff can change this' });
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const p = await Project.findOne({ _id: req.params.id, cohort: req.cohort._id }).select('_id');
    if (!p) return notFound(res);

    const b = req.body || {};
    const set = {};
    if ('enabled' in b) {
      if (b.enabled !== null && typeof b.enabled !== 'boolean') {
        return res.status(400).json({ message: 'enabled must be true, false or null' });
      }
      set['studentEdit.enabled'] = b.enabled;
    }
    for (const k of EDIT_FLAGS) {
      if (!(k in b)) continue;
      if (typeof b[k] !== 'boolean') return res.status(400).json({ message: `${k} must be true or false` });
      set[`studentEdit.${k}`] = b[k];
    }
    if (!Object.keys(set).length) return res.status(400).json({ message: 'Nothing to change' });

    await Project.updateOne({ _id: p._id }, { $set: set });
    const fresh = await Project.findById(p._id).select('studentEdit').lean();
    res.json({ studentEdit: publicStudentEdit(fresh) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};