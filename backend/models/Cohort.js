const mongoose = require('mongoose');

const STAFF_ROLES = ['mentor', 'guide', 'supervisor'];

// keys must match FEATURE_GROUPS in frontend/src/config/cohort.js
const FEATURE_DEFAULTS = {
  grading: false,
  rubrics: false,
  review: false,
  peerReview: false,
  viva: false,
  discussion: true,
  announcements: true,
  projects: false,
  submissions: false,
  milestones: false,
  attendance: false,
};
const FEATURES = Object.keys(FEATURE_DEFAULTS);

const featuresShape = Object.fromEntries(
  FEATURES.map((k) => [k, { type: Boolean, default: FEATURE_DEFAULTS[k] }])
);

const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['student', ...STAFF_ROLES], required: true },
    addedAt: { type: Date, default: Date.now },

    // per-term details of a student (staff leave these empty)
    semester: { type: String, trim: true, default: '' },
    division: { type: String, trim: true, default: '' },
    rollNumber: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['active', 'withdrawn'], default: 'active' },
    statusNote: { type: String, trim: true, default: '' },
    statusAt: { type: Date },
  },
  { _id: false }
);

const cohortSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    academicYear: { type: String, trim: true, default: '', maxlength: 40 },
    program: { type: String, trim: true, default: '', maxlength: 40 },
    semester: { type: String, trim: true, default: '', maxlength: 20 }, // default for new students
        type: { type: String, enum: ['general', 'udp', 'rm'], default: 'general' }, // purpose: general / UDP / research methodology
    podMin: { type: Number, default: 1, min: 1, max: 20 }, // students per pod
    podMax: { type: Number, default: 5, min: 1, max: 30 },
    podFormOpen: { type: Boolean, default: true }, // can students create pods now?
    podEditOpen: { type: Boolean, default: false }, // can students edit / delete their own pod?
    podFormToken: { type: String, default: '' }, // secret in the shared form link
    status: { type: String, enum: ['active', 'archived'], default: 'active' },

    // which kinds of staff this cohort has (at least one)
    staffRoles: {
      type: [{ type: String, enum: STAFF_ROLES }],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Select at least one staff role (mentor, guide or supervisor)',
      },
    },

    // what is allowed inside this cohort (marks, discussion, ...)
    features: featuresShape,

    members: [memberSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

cohortSchema.index({ 'members.user': 1 });
cohortSchema.index({ status: 1, createdAt: -1 });

const Cohort = mongoose.model('Cohort', cohortSchema);
Cohort.STAFF_ROLES = STAFF_ROLES;
Cohort.FEATURES = FEATURES;
module.exports = Cohort;