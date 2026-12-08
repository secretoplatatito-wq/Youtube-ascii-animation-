# Security & Privacy Policy

## Client-Side Processing Guarantee

ASCII Motion Studio is architected as a static web application:

- **Zero Video Uploads:** Uploaded MP4, WebM, and MOV files are read locally through the browser's `File` / `BlobSource` APIs and never transmitted to external servers.
- **Zero Telemetry or Trackers:** The application includes no analytics beacons, advertising scripts, or third-party tracking SDKs.
- **No Secrets Required:** No API keys, OAuth credentials, or backend databases are used.

## Reporting a Vulnerability

If you discover a security issue (such as unsafe XML/VTT escaping or a browser memory exhaustion vector), please open a private security advisory or repository issue with reproduction steps and browser version details.
