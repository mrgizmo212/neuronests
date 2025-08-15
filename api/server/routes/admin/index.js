const express = require('express');
const { requireJwtAuth, checkAdmin } = require('~/server/middleware');

const router = express.Router();

router.use(requireJwtAuth);
router.use(checkAdmin);

router.use('/users', require('./users'));
router.use('/users', require('./userConvos'));
router.use('/reporting', require('./reporting'));
router.use('/groups', require('./groups'));

module.exports = router;
