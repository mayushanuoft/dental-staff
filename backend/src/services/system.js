'use strict';

class SystemService {
    static system_configuration = {
    reset_cooldown: 1,          // seconds
    negotiation_window: 600,    // seconds
    job_start_window: 168,       // hours
    availability_timeout: 60,    // seconds
    secret_key: "michaelandmayushansecretkey123987!"
    }

    static get(key) {
        if (!(key in this.system_configuration)) return {error: 'invalid configuration key'};
        return this.system_configuration[key];
    }
    
    static set(key, value) {
        if (!(key in this.system_configuration)) return {error: 'invalid configuration key'};
        if (typeof value !== 'number' || value < 0) return {error: 'invalid value'};

        this.system_configuration[key] = value;
        return {[key]: value}
    }

    static getResetCooldown() { return SystemService.get('reset_cooldown'); }

    static getNegotiationWindow() { return SystemService.get('negotiation_window'); }
    static setNegotiationWindow() { return SystemService.set('negotiation_window', seconds); }
    
    
    static getAvailabilityTimeout() { return SystemService.get('availability_timeout'); }
    // static setAvailabilityWindow() { return SystemService.set('availability_timeout', seconds); }

}

module.exports = {SystemService}