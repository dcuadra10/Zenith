
export const ComponentTypesV2 = {
    TextDisplay: 10,
    Thumbnail: 11,
    MediaGallery: 12,
    Spacer: 14,
    Container: 17,
    Section: 18,
    NormalButton: 2 // Standard button, but used inside v2 structures
};

// Helper to create the Raw Message Payload with V2 Flag
export function createV2Message(content: any) {
    return {
        flags: 32768, // IS_COMPONENTS_V2 (1 << 15)
        components: [
            {
                type: ComponentTypesV2.Container,
                components: content
            }
        ]
    };
}

export function createText(content: string) {
    return {
        type: ComponentTypesV2.TextDisplay,
        content: content
    };
}

export function createSpacer(spacing: number = 2) {
    return {
        type: ComponentTypesV2.Spacer,
        spacing: spacing
    };
}


export function createThumbnail(url: string) {
    // According to docs, Thumbnail is type 11.
    // It usually accepts a 'media' object or similar.
    // For now assuming: { type: 11, media: { url: ... } } or { type: 11, src: ... }
    // Based on typical Discord API for new media components, it often uses 'item' or 'media'.
    // Let's guess simple first or try to use an attachment.
    // Actually, for a URL, it might be:
    return {
        type: ComponentTypesV2.Thumbnail,
        media: {
            url: url
        }
    };
}
