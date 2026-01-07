# RealityCheck

A behavioral friction Firefox extension designed to reduce compulsive browsing.

## Overview

RealityCheck helps you regain control over your time on distracting websites. Instead of blocking access, it asks you to set an intention ("How long do you want to spend here?") and gently reminds you when your time is up by turning the page grayscale.

## Features

- **Intention Modal**: Asks for a time commitment when visiting tracked sites.
- **Friction Mode**: Turns the page grayscale when your time is up.
- **Time Tracking**: Privately tracks time spent on specific domains to show you your average usage.
- **Privacy First**: All data is stored locally on your device. No analytics, no cloud, no tracking.

## Installation (Developer Mode)

Since this is a local project, you can install it as a temporary add-on in Firefox:

1.  Open Firefox.
2.  Navigate to `about:debugging#/runtime/this-firefox` in the address bar.
3.  Click the **Load Temporary Add-on...** button.
4.  Navigate to the `realitycheck` folder and select the `manifest.json` file.
5.  The extension is now installed and active.

## Usage

1.  **Visit a Tracked Site**: Go to `reddit.com`, `youtube.com`, or add your own in the popup.
2.  **Set Intention**: A modal will appear showing your average visit time. Enter how many minutes you intend to spend.
3.  **Browse**: Click "Start Browsing". A timer runs in the background.
4.  **Time's Up**: When the timer expires, the page will turn black and white (grayscale). This is your cue to wrap up.
5.  **Check Stats**: Click the RealityCheck icon in the toolbar to see your daily usage and manage tracked sites.

## Default Tracked Sites

- facebook.com
- instagram.com
- twitter.com / x.com
- reddit.com
- youtube.com
- tiktok.com
- linkedin.com

## Technical Details

- **Stack**: Vanilla JavaScript, HTML, CSS.
- **API**: WebExtensions (Manifest V3).
- **Storage**: `browser.storage.local`.

## Manual Testing

To verify the extension is working:

1.  **Popup**: Click the extension icon. You should see "Today: 0h 0m" and a list of sites.
2.  **Add Site**: Enter `example.com` in the popup and click "Add".
3.  **Visit Site**: Go to `https://example.com`.
4.  **Modal**: Verify the "Reality Check" modal appears.
5.  **Prediction**: Enter `1` minute and press Enter.
6.  **Friction**: Wait 1 minute. The page should turn grayscale.
7.  **Stats**: Open the popup again. You should see the time accumulating (stats update after session ends or periodically if implemented, currently session ends on tab switch).
    - *Note: Stats update when the session ends (tab closed or domain switched).*

## License

MIT
