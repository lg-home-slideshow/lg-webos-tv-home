# TV Home

A calm, clean **Home screen for rooted LG TVs with webOS 10** (LG's
"webOS 25"): your photos in the background, the clock, and your apps in a
dock. No banners, no ads, no recommendations.

**Have a Samsung TV?** There is a version for it here:
[TV Home for Samsung](https://git.alqu.ch/Avid9777/smasmug-home-tv).

![LG's Home screen and TV Home, side by side](docs/before-after.gif)

<sub>▶ [Drag the divider yourself](https://lg-home-slideshow.github.io/lg-webos-tv-home/)</sub>

**On the TV**

- **Your photos** as the background, cross-fading and slowly drifting
- **Clock, greeting and date**, with your name if you like
- **A dock** for your favourite apps and inputs (HDMI), in your order
- **All apps** one step down: apps, inputs and the ones you hid, with the
  TV's IP address at the bottom
- **Hold OK** on any app to move it, add it to the dock, hide it or uninstall it
- **Photos only** one step up: the dock and clock make way
- Works with the arrow keys and with the Magic Remote's pointer

**From your phone**

- **A photo page** in the browser, in TV Home's own look: add photos
  and choose which part of each the TV shows, reorder and remove them, show
  one right away, set how long each one stays; in English and Italian
- **An optional password**, so only your household can change the photos

**Safe**

- Nothing on the TV's system is changed: TV Home is laid over LG's Home in
  memory at every start
- If TV Home stops answering, the TV gets LG's Home back by itself;
  uninstalling brings back LG's Home exactly as it was

![TV Home: background photos changing](docs/backgrounds.gif)

![All apps](docs/all-apps.jpg)

## Contents

- [What you need](#what-you-need)
- [Install](#install)
- [Update](#update)
- [Using it on the TV](#using-it-on-the-tv)
- [The photo page](#the-photo-page)
- [The setup menu](#the-setup-menu)
- [Settings](#settings)
- [Security and privacy](#security-and-privacy)
- [Good to know](#good-to-know)
- [How it works](#how-it-works)

## What you need

- An LG TV with **webOS 10**, rooted, with the
  [Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel)
  installed and **SSH enabled** in its settings
- A Windows PC on the same network (Windows 10 or 11; OpenSSH is built in)
- Optional: **ffmpeg** (`winget install Gyan.FFmpeg.Essentials`) to prepare
  photos in any format (HEIC, WebP...) and at the TV's size. Without it, JPG
  and PNG photos are sent as they are. Photos added from the phone never
  need it.
- The TV's root password (default `alpine`), asked once per run. The setup
  offers to create an SSH key on the first run; after that no password is
  needed, and after the TV's next restart only that key can log in.

## Install

1. Get the latest `TV-Home.zip` from
   [Releases](https://github.com/lg-home-slideshow/lg-webos-tv-home/releases)
   and unpack it anywhere on your PC.
2. Put your photos in the `Fotos` folder, or leave it empty and add them from
   your phone later.
3. Double-click **`Start.cmd`** and choose **1 Install or update**.
4. Answer the questions:
   - the TV's IP address and the SSH key
   - the name in the greeting, the language of the date, the clock
   - seconds per photo
   - whether the photo page gets a password (typed twice, not shown)
5. The setup checks the TV, prepares the photos, copies everything over and
   makes TV Home the Home screen. Your answers are remembered for the next
   run (the password is not: only whether one is set).

## Update

1. Unpack the new ZIP and copy your `settings.json` into it.
2. Leave `Fotos` empty to keep the photos on the TV. Photos in `Fotos`
   replace **all** photos on the TV, including those added from the phone.
3. Run **1 Install or update** again.

The dock, hidden apps, the photo page's settings and its password stay. To
change or remove the password, answer `new` or `-` when the setup asks.

## Using it on the TV

| Key | What it does |
|---|---|
| ◀ ▶ | move along the dock |
| **OK** | open the app or input |
| **hold OK** | options: move, add to / remove from the dock, hide, uninstall |
| ▼ | All apps (▲ or Back to return) |
| ▲ | photos only (▶ next photo; ▼, OK or Back to return) |

With the Magic Remote: point at a tile and click to open it; press and hold
for its options.

**Moving an app in the dock:** hold OK on it, choose **Move**, then ◀ ▶ to
place it and OK.

**Adding an app to the dock:** in All apps, hold OK on it and choose **Add to
dock**, then ◀ ▶ to place it and OK.

**Hiding an app:** hold OK on it and choose **Hide**. It leaves the dock and
All apps.

**Showing a hidden app again:** press ▼ for All apps and go to the very end:
hidden apps wait there, dimmed, in a section called **Hidden**. Hold OK on the
app and choose **Show again**. It is back in All apps; to have it in the dock
as well, add it to the dock as above.

**Finding the TV's IP address:** press ▼ for All apps. The address, and the
photo page's address, are at the bottom.

## The photo page

Open **`http://<tv-ip>:8651`** on a phone or computer at home. The address is
at the bottom of All apps on the TV. Tip: add it to your phone's home screen.

<img src="docs/photo-page.jpg" alt="The photo page on a phone" width="300">
<img src="docs/photo-page-framing.jpg" alt="Choosing the part of a photo the TV shows" width="300">

The page looks like TV Home: the photo on the TV right now, blurred, behind
frosted glass.

- **Add photos**: tap the **+** box and pick one or more. For each, choose
  the part the TV shows: drag it, zoom with two fingers or the slider,
  **Rotate**, **Centre**. Outlines show where the clock and the dock go.
  **Add all** takes this photo and the rest without asking again. The phone
  sends only the chosen part, at most 4K, without its location data.
- **HEIC photos** work only if your browser can open them (Safari can). If
  not, the page says so: save them as JPEG first.
- **Reorder**: drag a photo along the strip (on a computer also ◀ ▶ on a
  selected photo). The slideshow follows this order.
- **Show one now**: tap it. The photo on the TV right now has a white ring
  and **On TV**.
- **Remove**: ✕ on the photo.
- **Next photo after**: how long each photo stays, from 10 seconds to an hour.
- **Language**: English or Italian, by default the phone's own. It changes
  only this page on this device, not the TV.

The TV picks up changes within a few seconds. It keeps up to 300 photos and
3 GB in all, so its storage never fills up.

### Password

Without a password, anyone on your home network can use the page. To set
one, run **1 Install or update** and answer **y** to *Protect the photo page
with a password?* (at least 4 characters).

- Each phone or computer signs in once and stays signed in for 30 days.
  **Sign out** is at the top right.
- After 5 wrong passwords from one device, it has to wait 15 minutes.
- Changing the password signs out every device.
- Forgot it? Run the setup again and answer `new`.

## The setup menu

| | |
|---|---|
| 1 Install or update | everything described above; your dock order stays, and the TV's photos too if `Fotos` is empty |
| 2 Change photos | replaces **all** photos on the TV with those in `Fotos`, including those added from the phone |
| 3 Back up | saves TV Home's files, settings, dock and photos from the TV to a `tv-backup-*.tar.gz` here |
| 4 Uninstall | gives LG's Home back and removes TV Home from the TV |

## Settings

The setup writes `/home/root/tv-home/config.json` on the TV. A few settings
are only there, for editing over SSH; they take effect after the TV's next
restart (or `sh /home/root/tv-home/tv-home.sh start`).

| Setting | Default | |
|---|---|---|
| `name` | | the name in the greeting (setup) |
| `locale` | `en-GB` | the language of the date (setup) |
| `hour24` | `true` | 24-hour clock (setup) |
| `photoSeconds` | `30` | seconds per photo (setup, or the photo page) |
| `dockSize` | `6` | apps in the dock at first |
| `photoPage` | `true` | `false` switches the photo page off |
| `photoPassword` | | the photo page's password as a hash (setup) |
| `photoToken` | | a key for scripts: `Authorization: Bearer <token>` |
| `photoHosts` | `[]` | names the photo page answers to besides IP addresses, `localhost` and `*.local` |

Updates keep `photoPage`, `photoToken`, `photoHosts` and `photoPassword`.

## Security and privacy

- **The photo page can only manage photos.** It cannot launch, install or
  remove apps, and it serves nothing but its own files and the photos.
- **Other websites cannot use it.** Like
  [Glasshouse](https://github.com/rorygallagher2024/glasshouse)'s dashboard,
  it refuses requests from other sites' pages and from names other than an
  IP address, `localhost`, `*.local` or `photoHosts` (no DNS rebinding).
- **With a password**, the photos themselves need a sign-in too. The TV keeps
  only a salted PBKDF2 hash; the sign-in is an `HttpOnly`, `SameSite=Strict`
  cookie that stops working as soon as the password changes.
- **TV Home's own service** (`127.0.0.1:8650`, apps and launching) answers
  only TV Home: web pages in the TV's browser cannot reach it.
- **Nothing leaves your home.** The pages load no web fonts or scripts from
  the internet. Photos are resized on your phone, and their location data is
  dropped before they are sent.
- `settings.json` on your PC holds your TV's address and the name in the
  greeting. Do not pass it on.

## Good to know

- After switching the TV on from off (a full start), LG's Home shows for a
  little while until TV Home takes over. Waking the TV from standby shows TV
  Home at once.
- Apps from the LG Content Store and the Homebrew Channel can be
  uninstalled; LG's own apps and the inputs can only be hidden.
- Only one Home screen can take LG's Home's place at a time. Using
  [Glasshouse](https://github.com/rorygallagher2024/glasshouse)'s Home?
  Choose **Use LG Home** in its dashboard's Home tab first; that switches only
  Glasshouse Home off, the rest of Glasshouse keeps working. The setup checks
  for this.
- Works together with
  [LG Home Slideshow](https://github.com/lg-home-slideshow/lg-home-slideshow):
  apps hidden there are hidden here too, and its slideshow is back whenever
  LG's Home is.
- **AirPlay:** if [UxAir](https://github.com/depius/uxair-webos) is
  installed, TV Home starts it in the background at every start and again
  after the TV wakes up (switching off closes all apps), so iPhones and iPads
  always find the TV. This needs a UxAir version that can run in the
  background; others open in front instead.
- Tested on webOS 10.3.1 (LG OLED C4).
- Logs on the TV: `/home/root/tv-home/tv-home.log` and `server.log`.
- By hand on the TV (over SSH): `sh /home/root/tv-home/tv-home.sh status`,
  `give` (LG's Home back until the next start) and `take` (TV Home again).

## How it works

- **`tv/tv-home.sh`** (on the TV, from the Homebrew Channel's startup folder
  at every start) mounts TV Home's app folder over LG's Home app under LG's
  app id, has the TV's app manager re-read it, and stops LG's Home: the Home
  button, Back out of an app and waking up then open TV Home. A watchdog gives
  LG's Home back if TV Home stops answering, and starts UxAir again after a
  wake-up. Everything is in memory; a restart undoes it.
- **`tv/app-qml/`** is TV Home itself, a QML app drawn by the TV's graphics
  chip (Qt Quick).
- **`tv/server.js`** runs with the TV's own Node.js:
  - on `127.0.0.1:8650`, for TV Home only, it lists the apps and inputs from
    the app manager, serves their icons and the photos, launches apps and
    keeps the dock order (`state.json`);
  - on port 8651 it serves the photo page (`tv/photos-ui/`) to the home
    network.
- **`Install-TVHome.ps1`** (Windows) asks the questions, prepares the photos
  and sends everything with **`install.sh`** over one SSH connection;
  `install.sh` checks the TV, installs, links the boot hook
  (`/var/lib/webosbrew/init.d/70-tv-home`) and makes TV Home the Home.
- **`tv/ui/`** is an earlier version for the TV's web browser engine (slower
  on the TV), kept for trying the design on a PC: `node tv/server.js --demo`,
  then open http://127.0.0.1:8650/ (Enter = OK, Esc = Back, hold Enter =
  options; a few JPGs in `tv/photos` give it a background). The photo page is
  then at http://127.0.0.1:8651/.

## Credits

- Replacing the Home app on webOS 10 the way
  [Glasshouse](https://github.com/rorygallagher2024/glasshouse) found out.
- Design inspired by [PearWebOS](https://github.com/Arnedeklerk/PearWebOS).
- Photos in the TV screenshots from [Unsplash](https://unsplash.com): Alexey
  Topolyanskiy, Andrew Ridley, Andrew Coelho and Joseph Barrientos.

## License

[MIT](LICENSE)

## Disclaimer

Use at your own risk. It runs as root on your TV. It does not write to the
TV's system partitions, but no responsibility is taken for any damage.
Not affiliated with or endorsed by LG Electronics.
