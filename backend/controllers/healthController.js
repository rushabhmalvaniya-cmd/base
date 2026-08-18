const mongoose = require('mongoose');

const getHealth = (req, res) => {
  const state = mongoose.connection.readyState;
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const status = state === 1 ? 'connected' : 'disconnected';

  res.status(200).json({
    server: 'running',
    db: status,
    dbState: state,
  });
};

module.exports = { getHealth };