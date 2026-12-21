// Pin downloads to a reviewed release; never silently replace installer assets.
export const windowsPreview = {
  version: "1.0.7 Preview 1",
  sha256: "d55a081b4461e47f93eef0cb1eec8ac4da248398d3a59a1c64af39b97ce533f8",
  url: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/download/v1.0.7-preview.1/Lumina-Piano-1.0.7-Setup.exe",
  notes: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/tag/v1.0.7-preview.1",
};

export const macPreview = {
  notes: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/tag/mac-preview-4",
  appleSilicon: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/download/mac-preview-4/Lumina-Piano-macOS-arm64-preview.zip",
  intel: "https://github.com/LifelessCoderShenk/Lumina-Piano/releases/download/mac-preview-4/Lumina-Piano-macOS-x64-preview.zip",
};

export const previewFeedbackUrl = "https://github.com/LifelessCoderShenk/Lumina-Piano/issues/new?" + new URLSearchParams({
  template: "preview-feedback.yml",
  title: "[Lumina preview] ",
}).toString();

