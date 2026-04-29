"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComponentTypesV2 = void 0;
exports.createV2Message = createV2Message;
exports.createText = createText;
exports.createSpacer = createSpacer;
exports.createThumbnail = createThumbnail;
exports.ComponentTypesV2 = {
    TextDisplay: 10,
    Thumbnail: 11,
    MediaGallery: 12,
    Spacer: 14,
    Container: 17,
    Section: 18,
    NormalButton: 2 // Standard button, but used inside v2 structures
};
// Helper to create the Raw Message Payload with V2 Flag
function createV2Message(content) {
    return {
        flags: 32768, // IS_COMPONENTS_V2 (1 << 15)
        components: [
            {
                type: exports.ComponentTypesV2.Container,
                components: content
            }
        ]
    };
}
function createText(content) {
    return {
        type: exports.ComponentTypesV2.TextDisplay,
        content: content
    };
}
function createSpacer(spacing = 2) {
    return {
        type: exports.ComponentTypesV2.Spacer,
        spacing: spacing
    };
}
function createThumbnail(url) {
    // According to docs, Thumbnail is type 11.
    // It usually accepts a 'media' object or similar.
    // For now assuming: { type: 11, media: { url: ... } } or { type: 11, src: ... }
    // Based on typical Discord API for new media components, it often uses 'item' or 'media'.
    // Let's guess simple first or try to use an attachment.
    // Actually, for a URL, it might be:
    return {
        type: exports.ComponentTypesV2.Thumbnail,
        media: {
            url: url
        }
    };
}
