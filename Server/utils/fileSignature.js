const fs = require("fs");

const SIGNATURES = {
    pdf: Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]), // %PDF-
    png: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    jpeg: Buffer.from([0xff, 0xd8, 0xff])
};

const MAX_SIGNATURE_LENGTH = 8;

/**
 * Inspects the leading magic bytes of a file on disk to verify it matches
 * at least one expected signature type ("pdf", "png", "jpeg").
 */
const validateFileSignature = async (filePath, allowedTypes = []) => {
    if (!filePath || !Array.isArray(allowedTypes) || allowedTypes.length === 0) {
        return false;
    }

    let fileHandle;
    try {
        fileHandle = await fs.promises.open(filePath, "r");
        const buffer = Buffer.alloc(MAX_SIGNATURE_LENGTH);
        const { bytesRead } = await fileHandle.read(buffer, 0, MAX_SIGNATURE_LENGTH, 0);

        return allowedTypes.some((type) => {
            const expected = SIGNATURES[type];
            if (!expected || bytesRead < expected.length) {
                return false;
            }
            return buffer.subarray(0, expected.length).equals(expected);
        });
    } catch {
        return false;
    } finally {
        if (fileHandle) {
            await fileHandle.close().catch(() => {});
        }
    }
};

module.exports = {
    validateFileSignature
};
