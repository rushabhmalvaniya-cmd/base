const crypto = require('crypto');
const mongoose = require('mongoose');
const Cohort = require('../models/Cohort');
const Project = require('../models/Project');

// PUBLIC (no login): the shared pod form, like a Google Form.
// Safety: secret link token, form-open switch, archived/feature checks, strict validation, rate limit.

const NOT_VALID = 'This form link is not valid';

const sameToken = (a, b) => {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
};

const cleanDetails = (v) =>
  (Array.isArray(v) ? v : [])
    .map((d) => ({
      label: String(d?.label ?? '').trim().slice(0, 40),
      value: String(d?.value ?? '').trim().slice(0, 300),
    }))
    .filter((d) => d.label && d.value)
    .slice(0, 12);

// students who may be picked: active, not withdrawn
const isPickable = (m) => m.user && m.role === 'student' && m.status !== 'withdrawn' && m.user.isActive !== false;

// returns the cohort for a valid link; otherwise answers the request itself and returns null
const loadCohort = async (req, res) => {
  const { cohortId, token } = req.params;
  const invalid = () => {
    res.status(404).json({ message: NOT_VALID }); // same answer for "no cohort" and "wrong token"
    return null;
  };
  if (!mongoose.isValidObjectId(cohortId)) return invalid();

  const cohort = await Cohort.findById(cohortId)
    .select('name academicYear status features podMin podMax podFormOpen podFormToken members')
    .populate('members.user', 'name isActive')
    .lean();
  if (!cohort || !sameToken(cohort.podFormToken, token)) return invalid();

  if (cohort.status === 'archived' || !cohort.features?.projects) {
    res.status(403).json({ message: 'This form is not available' });
    return null;
  }
  return cohort;
};

// GET /api/public/pod-form/:cohortId/:token
exports.getForm = async (req, res) => {
  try {
    const cohort = await loadCohort(req, res);
    if (!cohort) return;

    const open = cohort.podFormOpen !== false;
    let students = [];
    if (open) {
      const pods = await Project.find({ cohort: cohort._id }).select('members').lean();
      const used = new Set(pods.flatMap((p) => p.members.map(String)));
      students = cohort.members
        .filter((m) => isPickable(m) && !used.has(String(m.user._id)))
        .map((m) => ({
          userId: String(m.user._id),
          name: m.user.name,
          sub: [m.division, m.rollNumber].filter(Boolean).join('-'), // no email / enrollment number
        }));
    }

    res.set('Cache-Control', 'no-store');
    res.json({
      cohort: {
        name: cohort.name,
        academicYear: cohort.academicYear || '',
        podMin: cohort.podMin ?? 1,
        podMax: cohort.podMax ?? 5,
        open,
      },
      students,
    });
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/public/pod-form/:cohortId/:token   body: { title, description, members[], details[] }
exports.submitForm = async (req, res) => {
  try {
    const cohort = await loadCohort(req, res);
    if (!cohort) return;
    if (cohort.podFormOpen === false) return res.status(403).json({ message: 'The pod form is closed' });

    const body = req.body || {};
    const title = String(body.title ?? '').trim().slice(0, 150);
    if (!title) return res.status(400).json({ message: 'Pod name is required' });

    // every selected id must be a real, active student of THIS cohort
    const allowed = new Map(cohort.members.filter(isPickable).map((m) => [String(m.user._id), m.user.name]));
    const asked = [...new Set((Array.isArray(body.members) ? body.members : []).map(String))];
    const members = asked.filter((id) => allowed.has(id));
    if (members.length !== asked.length) {
      return res.status(400).json({ message: 'Some selected students are not available. Refresh and try again.' });
    }

    const { podMin = 1, podMax = 5 } = cohort;
    if (members.length < podMin || members.length > podMax) {
      return res.status(400).json({
        message: `A pod needs ${podMin === podMax ? podMin : `${podMin} to ${podMax}`} student${podMax === 1 ? '' : 's'}`,
      });
    }

    // one pod per student
    const taken = await Project.find({ cohort: cohort._id, members: { $in: members } }).select('members').lean();
    if (taken.length) {
      const wanted = new Set(members);
      const names = [...new Set(taken.flatMap((p) => p.members.map(String)).filter((id) => wanted.has(id)))].map(
        (id) => allowed.get(id)
      );
      return res.status(400).json({ message: `Already in another pod: ${names.join(', ')}` });
    }

    const pod = await Project.create({
      cohort: cohort._id,
      title,
      description: String(body.description ?? '').trim().slice(0, 2000),
      members,
      staff: [],
      details: cleanDetails(body.details),
    });

    // two people submitting the same student at the same instant: the older pod wins
    const clash = await Project.exists({ cohort: cohort._id, _id: { $lt: pod._id }, members: { $in: members } });
    if (clash) {
      await pod.deleteOne();
      return res.status(409).json({ message: 'One of the students was just added to another pod. Please refresh.' });
    }

    res.status(201).json({ pod: { title: pod.title } });
  } catch {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};