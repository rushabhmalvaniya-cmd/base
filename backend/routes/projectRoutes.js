const express = require('express');
const {
  listPeople,
  listProjects,
  createProject,
  updateProject,
  deleteProject,
  updatePermissions,
} = require('../controllers/projectController');

// mounted in app.js behind protect + requireFeature('projects')
const router = express.Router({ mergeParams: true });

router.get('/people', listPeople);
router.get('/', listProjects);
router.post('/', createProject);
router.patch('/:id/permissions', updatePermissions);
router.patch('/:id', updateProject);
router.delete('/:id', deleteProject);

module.exports = router;