# Nox v51 · web and mobile

## Try the new workflows

- Sign in to Nox Cloud and choose **+ → Shared projects**. Create a board and save its owner code privately before leaving. Add tasks and notes. Preview chat text only copies it into the editable note. Check the text before posting.
- In the owner panel, create a separate viewer or editor code for each participant. Participants use their own authenticated session and enter the code in **Open board**. Do not share the cloud login or owner code. Codes are bearer credentials within authenticated sessions, not verified identities. Revoke a code to block future requests. Existing copies cannot be recalled. Access expires after 90 days. Expiry does not guarantee immediate storage deletion.
- Refresh before editing a board from another device. Conflicting writes are rejected. Copy any unsaved text before switching boards. Project entries use server-side encryption in private Blob storage. Boards are separate from existing project folders, passphrase sync and personal memories.
- Use **+ → Private cloud sync** for personal devices. The iPhone source supports manual merging of complete text chats with the Personal passphrase workspace. Use the same passphrase. The browser can also synchronize automatically. Back up first. Deletions can reappear and divergent edits require review. Original images, temporary chats and pending drafts are not transferred. iPhone-created metadata is included on first upload. Existing web metadata takes priority.
- In Voice chat choose a language, installed voice and playback speed. Mute stops microphone capture. The in-memory transcript clears on dialog close. Device/browser support varies. Speech providers may process audio. Android wrapper dictation requires a speech provider and user confirmation. Voice conversations are turn based.
- The separate iPhone source includes on-device CSV analysis, charting and summary sharing. Its bundled JavaScript analysis engine is the same one used in the web app. No user file leaves the device for analysis.

## Release checks

Node suites, Python server cases, and Playwright desktop/mobile checks use synthetic examples. The project and sync tests exercise signed sessions, revision conflicts, role enforcement, revocation and metadata using in-memory storage. Real provider devices, signed iOS/Android builds, speech recognition and live private storage have not been verified. These workflows require service credentials already configured on the host. No access codes, board invites or personal conversations are bundled.
