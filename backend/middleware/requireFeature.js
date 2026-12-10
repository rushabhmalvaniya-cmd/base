const mongoose = require('mongoose');
const Cohort = require('../models/Cohort');

const ADMIN_ROLES = ['admin', 'superadmin'];
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Guards every module that lives inside a cohort.
 *   - the URL must contain :cohortId
 *   - caller must be admin/superadmin or a member of that cohort
 *   - if `feature` is given, that tool must be switched on for the cohort
 *   - writes are refused for archived cohorts and for withdrawn students
 * Sets: req.cohort, req.cohortRole (null for admins), req.membership
 *
 * Mount (app.js):
 *   app.use('/api/cohorts/:cohortId/projects', protect, requireFeature('projects'), projectRoutes);
 * and in the module's route file: express.Router({ mergeParams: true })
 */
const requireFeature = (feature) => async (req, res, next) => {
  try {
    const { cohortId } = req.params;
    if (!mongoose.isValidObjectId(cohortId)) {
      return res.status(404).json({ message: 'Cohort not found' });
    }

    // load the cohort plus only the caller's own membership row
    const cohort = await Cohort.findById(cohortId)
      .select({
        name: 1,
        status: 1,
        staffRoles: 1,
            features: 1,
        podMin: 1,
        podMax: 1,
        podFormOpen: 1,
        podEditOpen: 1,
        podFormToken: 1,
        members: { $elemMatch: { user: req.user._id } },
      })
      .lean();
    if (!cohort) return res.status(404).json({ message: 'Cohort not found' });

    const isAdmin = ADMIN_ROLES.includes(req.user.role);
    const mine = cohort.members?.[0] || null;
    if (!isAdmin && !mine) {
      return res.status(403).json({ message: 'You are not part of this cohort' });
    }

    if (feature && !cohort.features?.[feature]) {
      return res.status(403).json({ message: 'This tool is not enabled in this cohort' });
    }

    if (WRITE_METHODS.has(req.method)) {
      if (cohort.status === 'archived') {
        return res.status(403).json({ message: 'This cohort is archived (read only)' });
      }
      if (mine?.role === 'student' && mine.status === 'withdrawn') {
        return res.status(403).json({ message: 'You have withdrawn from this cohort' });
      }
    }

    req.cohort = cohort;
    req.membership = mine;
    req.cohortRole = mine ? mine.role : null;
    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = requireFeature;