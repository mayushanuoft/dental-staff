import prisma from '../prisma.js';
import bcrypt from 'bcrypt';
import pkg from 'jsonwebtoken';
const { sign: jwtSign } = pkg;
import { v4 as uuidv4 } from 'uuid';
import { SystemService } from './system.js';

const resetCooldowns = {};
// let resetCooldownSeconds = 1;

class AuthService {
    static async login(email, password){
        const account = await prisma.account.findUnique( { where: {email} });
        if (!account) return { error: 'missing_fields' };

        const passwordMatch = await bcrypt.compare(password, account.password);
        if (!passwordMatch) { return { error: 'invalid_credentials' }; }

        // in case -- double check whether i need this
        if (!account.activated) { return { error: 'not_activated' };}

        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        const token = jwtSign(
            {id: account.id, role: account.role},
            SystemService.get("secret_key"),
            {expiresIn: '7d'}
        );

        return { token, expiresAt };
    }

    static async requestReset(email, ip){
        if (!email) return {error: 'missing_fields'}

        const lastReq = resetCooldowns[ip];
        const cooldown = SystemService.get("reset_cooldown") * 1000;

        if (lastReq && Date.now() - lastReq < cooldown){
            return { error: 'too_many_requests'};
        }

        const account = await prisma.account.findUnique( { where: { email } });
        if (!account) return { error: 'invalid_credentials' };

        resetCooldowns[ip] = Date.now();

        const token = uuidv4();
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        await prisma.resetToken.create({
            data: { token, accountId: account.id, expiresAt}
        });

        return { token, expiresAt }
    }

    static async consumeResetToken(resetToken, email, newPassword){

        const record = await prisma.resetToken.findUnique({
            where: {token: resetToken},
            include: {account: true}
        });

        if (!record) return {error: 'not_found'};
        if (record.usedAt) return {error: 'not_found'};
        if (record.expiresAt < new Date()) return {error: 'expired_token'};
        if (email !== undefined && record.account.email !== email) return {error: 'unauthorized'};

        const updateData = { activated: true };
        // maybe new password validation?
        if (newPassword) { updateData.password = await bcrypt.hash(newPassword, 10); }

        await prisma.$transaction([
            prisma.account.update({
                where: {id: record.accountId },
                data: updateData
            }),
            prisma.resetToken.update({
                where: {id: record.id },
                data: { usedAt: new Date() }
            })
        ]);
        return { success: true }
    }
}

export { AuthService };
