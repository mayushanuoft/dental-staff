const { TokenExpiredError } = require("jsonwebtoken");
const {AuthService} = require("../services/auth");
const { notValidString, isValidPassword } = require("../validators/validators");

async function loginController (req, res) {
    const {email, password} = req.body;

    if (!email || !password ) { return res.status(400).json({ error: 'Missing fields'}); }

    const result = await AuthService.login(email, password);
    if (result.error === 'missing_fields' || result.error === 'invalid_credentials') {
        return res.status(401).json({ error: "Invalid credentials" });
    }
    if (result.error == 'not_activated') {
        return res.status(403).json({ error: 'Account not activated' });
    }

    return res.status(200).json({ token: result.token, expiresAt: result.expiresAt});
}

async function requestResetController(req, res) {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Missing email '});

    const ip = req.ip
    const result = await AuthService.requestReset(email, ip);

    if (result.error === 'too_many_requests') return res.status(429).json({ error: 'Too many requests'});
    if (result.error === 'invalid_credentials') return res.status(404).json({ error: 'Email not found'});

    return res.status(202).json({ resetToken: result.token, expiresAt: result.expiresAt });
}

async function consumeResetTokenController(req, res){
    const { resetToken } = req.params;
    const { email, password } = req.body;
    
    if (password !== undefined && !isValidPassword(password)) return res.status(400).json({ error: 'Invalid password '});


    const result = await AuthService.consumeResetToken(resetToken, email, password);
    if (result.error === 'not_found') return res.status(401).json({ error: 'Token not found' });
    if (result.error === 'expired_token') return res.status(410).json({ error: 'Token expired' });
    if (result.error === 'unauthorized') return res.status(401).json({ error: 'Email does not match token' });
    
    return res.status(200).json({ activated: true });
}

function methodNotAllowed(req, res) {
    return res.status(405).json({error: "Method not allowed"});
}

module.exports = { loginController, requestResetController, consumeResetTokenController, methodNotAllowed };
