const express = require('express');
const router = express.Router();
const {
  listCohorts,
  listMine,
  getCohort,
  createCohort,
  updateCohort,
  deleteCohort,
  addMembers,
  removeMember,
  updateMember,
  importStudents,
  copyMembers,
} = require('../controllers/cohortController');
const { protect, authorize } = require('../middleware/auth');

const admin = authorize('admin', 'superadmin');

router.use(protect);

router.get('/mine', listMine); // keep above '/:id'
router.get('/', admin, listCohorts);
router.post('/', admin, createCohort);

router.get('/:id', getCohort); // admin or member (checked inside)
router.patch('/:id', admin, updateCohort);
router.delete('/:id', admin, deleteCohort);

router.post('/:id/members', admin, addMembers);
router.patch('/:id/members/:userId', admin, updateMember);
router.delete('/:id/members/:userId', admin, removeMember);
router.post('/:id/import', admin, importStudents);
router.post('/:id/copy-members', admin, copyMembers);

module.exports = router;