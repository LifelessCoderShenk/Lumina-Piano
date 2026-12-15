// Pin downloads to a reviewed release; never silently replace installer assets.
export const windowsPreview = {
  version: "1.0.6 Preview 1",
  sha256: "5834f20aa219ebc3d6ac212d340db2a95197dc75df58f2ba40ab463ccbe44af7",
  url: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/download/v1.0.6-preview.1/Lumina-Piano-1.0.6-Setup.exe",
  notes: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/tag/v1.0.6-preview.1",
};

export const macPreview = {
  notes: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/tag/mac-preview-2",
  appleSilicon: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/download/mac-preview-2/Lumina-Piano-macOS-arm64-preview.zip",
  intel: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/download/mac-preview-2/Lumina-Piano-macOS-x64-preview.zip",
};

export const previewFeedbackUrl = "https://github.com/LifelessCoderShenk/Lumina-Piano/issues/new?" + new URLSearchParams({
  template: "preview-feedback.yml",
  title: "[Lumina preview] ",
}).toString();

