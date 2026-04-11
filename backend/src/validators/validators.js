function notValidString(string) {
    if (string === undefined ||
        string === "" ||
        typeof string !== "string") {
        return true;
    } else {
        return false;
    }
}

function ValidBoolean(string) {
    if (string === "true") {
        return true;
    } else if (string === "false") {
        return false;
    } else if (string === undefined) {
        return undefined;
    } else {
        return null;
    }
}

function updateHelper(dictionary, key, value, type, nullable = false) {
    if (value === undefined) {
        return true;
    }
    if (value === null) {
        if (!nullable) {
            return false;
        }
        dictionary[key] = null;
        return true;
    }
    if (typeof value !== type) {
        return false;
    }
    dictionary[key] = value;
    return true;
}

function isValidPassword(password){
    return typeof password === "string" && password.length > 0;
}

function isValidEmail(email) {
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9._%-]+\.[a-zA-Z]{2,}$/.test(email)
}

function isValidDate(dateString){
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date);
}

module.exports = { notValidString, ValidBoolean, isValidPassword, isValidEmail, isValidDate, updateHelper}
