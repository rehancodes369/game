# Roadmap
- M0: engine-neutral browser shell, tests and CI configuration.
- M1: confirm genre, camera, controls and core loop; select engine; playable vertical slice with restart and win/loss where appropriate.
- M2: realistic materials, lighting, animation, physics and audio.
- M3: content, accessibility, performance and browser compatibility.
- M4: release and deployment.

Architecture: browser entry in public/, simulation modules in src/, tests in tests/, assets under public/assets/ with license manifest. Engine selection deferred. No recovered branches existed before bootstrap. CI execution and browser rendering require verification.