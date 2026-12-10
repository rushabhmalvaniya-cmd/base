const mongoose = require('mongoose');

// "Project" is the generic entry; each cohort names it itself (Project, Research paper, Group, ...)
const projectSchema = new mongoose.Schema(
  {
    cohort: { type: mongoose.Schema.Types.ObjectId, ref: 'Cohort', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, default: '', maxlength: 2000 },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // students
    staff: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // mentors / guides / supervisors
    // anything else: PDF name, group name, topic ...
    details: {
      type: [
        {
          _id: false,
          label: { type: String, trim: true, maxlength: 40 },
          value: { type: String, trim: true, maxlength: 300 },
        },
      ],
      default: [],
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // per-pod switch: what the students of THIS pod may change themselves
    studentEdit: {
      enabled: { type: Boolean, default: null }, // null = follow the cohort's podEditOpen
      title: { type: Boolean, default: true },
      description: { type: Boolean, default: true },
      members: { type: Boolean, default: true }, // change partners
      details: { type: Boolean, default: true },
      remove: { type: Boolean, default: false }, // delete the pod
    },
  },
  { timestamps: true }
);

projectSchema.index({ cohort: 1, members: 1 });

module.exports = mongoose.model('Project', projectSchema);