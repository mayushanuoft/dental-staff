'use strict';
const { SystemService } = require('../services/system');

async function resetCooldownController(req, res) {
    const { reset_cooldown } = req.body;
    if (typeof reset_cooldown !== 'number') return res.status(400).json({ error: 'Invalid payload' });
    const result = SystemService.set('reset_cooldown', reset_cooldown);
    if (result.error) return res.status(400).json({ error: result.error });
    return res.status(200).json(result);
}

async function negotiationWindowController(req, res) {
    const { negotiation_window } = req.body;
    if (typeof negotiation_window !== 'number') return res.status(400).json({ error: 'Invalid payload' });
    const result = SystemService.set('negotiation_window', negotiation_window);
    if (result.error) return res.status(400).json({ error: result.error });
    return res.status(200).json(result);
}

async function jobStartWindowController(req, res) {
    const { job_start_window } = req.body;
    if (typeof job_start_window !== 'number') return res.status(400).json({ error: 'Invalid payload' });
    const result = SystemService.set('job_start_window', job_start_window);
    if (result.error) return res.status(400).json({ error: result.error });
    return res.status(200).json(result);
}

async function availabilityTimeoutController(req, res) {
    const { availability_timeout } = req.body;
    if (typeof availability_timeout !== 'number') return res.status(400).json({ error: 'Invalid payload' });
    const result = SystemService.set('availability_timeout', availability_timeout);
    if (result.error) return res.status(400).json({ error: result.error });
    return res.status(200).json(result);
}

module.exports = {
    resetCooldownController,
    negotiationWindowController,
    jobStartWindowController,
    availabilityTimeoutController
};
