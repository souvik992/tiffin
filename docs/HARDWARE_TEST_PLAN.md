# Hardware and platform test plan (everything this sandbox could NOT prove)

Fill in result/date/tester. A printer model is "supported" only after its row passes.

## Machines
| Check | Win 10 low-end (Celeron, 4 GB, HDD) | Win 10 SSD | Win 11 |
|---|---|---|---|
| Install from a clean image, run as standard user | | | |
| Cold start to billing-ready (target 3 s SSD / 6 s HDD) | | | |
| `node scripts/bench.ts 100000` numbers vs README targets | | | |
| 8-hour idle then bill: memory growth under 100 MB | | | |
| Hard power cut mid-bill (10 times): bill whole or absent, app starts, journal repaired | | | |
| Kill the process mid-bill (Task Manager) | | | |
| Disk full / low space message | | | |
| Restore drill: `npm run restore -- <backup>` on a copy of a real shop, then check bills, stock and photos | | | |
| Backup to a USB drive or second disk (including the `images` folder) | | | |
| Antivirus on (Defender + one third-party) | | | |
| Regional settings (Hindi UI, DD/MM, comma decimal) | | | |
| DPI scaling 125/150 % | | | |

## Printers (repeat per model: Epson TM-T82/T88, TVS, Rongta, Xprinter, others you sell)
| Check | USB (spooler RAW) | LAN :9100 | Bluetooth COM |
|---|---|---|---|
| 58 mm: no line wraps wrongly (32 chars) | | | |
| 80 mm: 48 chars | | | |
| Long bill (100+ lines) prints completely, no dropped data | | | |
| Auto-cut | | | |
| Cash drawer opens on cash only | | | |
| Printer off, then on: queued jobs print in order | | | |
| Paper out / cover open behaviour | | | |
| UPI QR scans from the paper | | | |
| Hindi receipt via raster (host feature) | | | |
| Safe chunk size (set `profile` if the model drops data) | | | |

## Windows spooler (RAW) transport
Address = the printer name exactly as shown in Windows Settings, Printers. Opt-in automated check:
`$env:POS_TEST_SPOOLER_PRINTER = "<name>"; node --test test/spooler.test.ts`

| Check | Result / date / tester |
|---|---|
| Missing printer gives "was not found in Windows" (automated) | Passed 2026-10-15, Windows 11 Pro 26200, Node 24.21, dev PC (not target hardware) |
| A receipt prints completely through a USB printer's Windows driver | |
| Same through a "Generic / Text Only" driver | |
| Driver that rejects RAW (v4/XPS-only) gives the "does not accept RAW data" message | |
| Printer paused / offline in Windows: job waits in the Windows queue; app shows it as printed (spooler accepted it). Decide if that is acceptable | |
| Unplug USB mid-job: no half receipt is printed later | |
| Time per job on the low-end PC (dev PC: about 0.65 s) | |
| Defender and one third-party antivirus allow the PowerShell helper (`-EncodedCommand`) | |
| Standard (non-admin) Windows user can print | |
| Printer name with non-English characters | |

## Plug-and-play USB printers
| Check | Result / date / tester |
|---|---|
| Device scan code (SetupAPI) reads real USB device paths and names | Passed 2026-10-15, Windows 11 dev PC (checked against keyboard/mouse/Bluetooth adapter) |
| Printing to a USB printer that is not plugged in says "not connected" (automated) | Passed 2026-10-15, Windows 11 dev PC |
| Plug in a thermal printer with NO driver: banner appears within ~15 s; "Use for bills" prints the test page | |
| Same printer moved to another USB socket still prints | |
| Printer with a Windows driver installed: offered as a Windows printer; prints | |
| Two identical printers (same vendor:product, no serial): each one prints to the right device | |
| Unplug during a long receipt: clear error, the bill prints again after replugging (retry) | |
| Paper out / cover open during a direct-USB print: the job times out with the paper message | |
| Standard (non-admin) Windows user can print directly over USB | |

## Wi-Fi / LAN and Bluetooth printers
| Check | Result / date / tester |
|---|---|
| TCP printing to a printer socket (automated, fake printer on the same PC) | Passed 2026-10-15, Windows 11 dev PC: test page and receipt bytes received |
| "Find printers" finds a real Wi-Fi printer on the shop network | |
| Wi-Fi printer that changes IP (DHCP): reserve the IP in the router and re-test | |
| Bluetooth: pair a 58 mm printer, pick its Outgoing COM port, test page prints | |
| Bluetooth printer switched off mid-day: job fails with a clear message, prints after it is back on (retry) | |
| Bluetooth: Incoming vs Outgoing COM port chosen by mistake gives a clear error | |
| Unknown COM port gives "was not found" (automated, real Windows) | Passed 2026-10-15, Windows 11 dev PC |
| USB printer appears in the installed-printers list with label USB | |
| Long receipt (100+ lines) over Bluetooth prints completely (chunk size, set `profile` if needed) | |
| Browser printing ("Print on screen") on the thermal printer driver at 58 and 80 mm | |
| Reports: Download CSV opens correctly in Excel on Windows (rupee amounts as numbers, ₹ and Hindi names readable); Download and Print / PDF work inside Electron (tested only in headless Chrome) | |

## Desktop app (Windows)
Done on the dev PC (Windows 11, standard user, no admin): install, run, uninstall; the end-to-end test against the dev, packaged and installed builds. Still to test:

| Check | Result |
|---|---|
| Signed in, close the POS window and open it again (and end the process in Task Manager, then open): still signed in, same bill; press Lock, close, open: still locked until the PIN | |
| Low-end shop PC (4 GB RAM, HDD): start-up time, memory, billing speed | |
| Rupee sign and a Hindi item name on a real receipt printer (Posiflex PP8800 and a 58 mm printer): sharp enough, lines aligned, print speed on a long Hindi bill | |
| Cash drawer opened from Billing > Open cash drawer on the real printer | |
| Handheld POS (Sunmi V2 type) and a touch-screen PC: billing with the View bill bar, dialogs, tap targets | |
| Payment machines (docs/PAYMENT_MACHINES.md): Paytm wireless and USB, Pine Labs wireless and PAD Controller, each on the company's test account and a real machine: card, UPI, decline, cancel, no internet, unplugged cable, reverse; then one small live payment | |
| Settings > Backups in the installed app: Windows folder picker, copies to a real USB drive (pull it out: error shown, billing unaffected), restore from it on a second PC | |
| Online backups against a hosted backup server over https: upload on shop internet, a large database (100 MB+), restore on a new PC | |
| Low-end shop PC: install and update time (zip installer; ~22 s on one core of the dev PC's SSD, HDD and antivirus not measured) | |
| Windows 10 22H2 | |
| A real receipt printer (USB driverless, USB Windows driver, Wi-Fi, Bluetooth) from inside the installed app | |
| Posiflex PP8800 on WinUSB (dev PC): found and opened without admin; printing confirmed working by the owner on 2026-10-15. Still to check: cash drawer, out-of-paper and unplug while printing, long bills | Works (owner report) |
| Signed installer: SmartScreen, and common antivirus with the PowerShell print helper | |
| Auto-update from a real HTTPS folder: download while billing, install on close, signature mismatch refused | |
| Power cut while billing, then start: integrity check, journal, print queue | |
| Sleep/hibernate and resume with the app open | |
| Touch screen: tapping, on-screen keyboard, no zoom | |
| CSV download (save dialog) and Print / PDF (Windows print dialog) from the installed app | |
| Windows sign-out and shutdown with the app open: closing backup taken | |

## Desktop app (Mac)
Built and tested only on GitHub's Mac machines (build, then the end-to-end test opens the built Apple-chip app: sign-in, a bill, reports, crash restart, single copy, clean close). Not yet tried on a real Mac:

| Check | Result |
|---|---|
| Install from the .dmg on an Apple-chip MacBook: Open Anyway, opens, bills; same on an Intel Mac with the x64 image | |
| Licence: the Mac's hardware id stays the same after a restart, a reinstall and a macOS update; a key for it opens the POS | |
| A Wi-Fi / LAN receipt printer from the Mac: bill, kitchen ticket, cash drawer | |
| Settings > Backups: Mac folder picker, copy to a USB drive | |
| Settings > Add-ons: install ODS and Payment machines from their .tiffinaddon files, restart, both Working; an online order arrives; a wireless Paytm/Pine Labs payment | |
| Quit with Cmd+Q and with the red close button: closing backup taken; shutdown with the app open | |
| Sleep and wake with the app open (MacBook lid) | |

## ODS add-on

| Check | Result |
|---|---|
| Add-on installer on a clean shop PC after the POS installer; restart prompt while the POS is open | |
| Add-on installer when the POS is not installed: clear message, nothing installed | |
| Map and address search on a shop internet connection (slow 4G, proxy), and cached tiles with the internet off | |
| POS update (0.2.x) with the add-on installed: add-on keeps working | |
| Live online orders on a shop PC: pair with a real hub over https, order from a phone, sound plays, Accept prints the bill and KOT on the shop printer | |
| Internet drop for 2-10 minutes during service: orders placed meanwhile arrive once after it returns; accepts made offline reach the customer | |
| PC restart with an accepted order not yet sent: it reaches the hub after the restart | |
| ODS 1.0.16 on a quickPOS signed in to a real PosiNext account (portal.posinext.com): Settings > Online orders shows the Order hub connected with the store's name, no link pasted; an order from the store's website arrives; Disconnect stays disconnected after a restart; "Connect with my PosiNext account" connects again | |
| Settings > Serviceability (ODS 1.0.15): only the free map shows, no map choice or Google key box; scrolling down, the map never covers the Save button, the side bar or the place suggestions; "empire brookfield" suggests a place, picking it moves the pin | |
| quickPOS 0.3.15 over an installed Tiffin POS, under test-only names (2026-11-21, this PC, `node scripts/test-installers.mjs` in desktop/): update stays in its folder, data kept, Desktop and Start menu shortcuts swapped to the new name, Apps entry and program name renamed, fresh install folder, ODS and payment machines installers find the POS (refuse without one), uninstall leaves nothing | passed (32 checks) |
| Still to see by eye on a spare PC with a real older Tiffin POS: the real quickPOS-Setup-0.3.15.exe over it; the orange arrows icon on the Desktop, taskbar and Start menu; the shop's real bills still there | |
| Place search screen: suggestions appear while typing, arrow keys + Enter, pasted Google Maps coordinates and link | |
| Online-order buzzer through the shop PC's speakers (and the Android machine's): loud enough at the counter, rings on the Billing screen, Silence works | |
| Road distances from a real OSRM server vs Google Maps for 10 shop addresses | |

Done on the dev PC (2026-11-10, POS dev build, ODS 1.0.14, `npm run test:e2e:shop`): the desktop app (Electron, temp data) with the signed ODS, a local hub and two network printers on TCP that recorded the ESC/POS bytes: buzzer rings within 0.5 s on Billing and repeats every 3 s until accepted; accept prints one bill and one KOT per prep station; item notes (`>> ...`) and the order note on the KOT; automatic accept rings and prints; after a window reload a waiting order still rings; the ODS Sound switch off silences everything on that PC (banner only); preparation clock and late alarm; print alarm with the kitchen printer off, Retry prints. Not on paper, not heard by a person.

Done on the dev PC (2026-10-16, ODS 1.0.0): the built signed package in a POS backend (temp folder) with a hub on the same PC: pair, website order, live on the ODS in under 0.2 s, accept = GST bill with 5% GST fee lines, customer sees accepted + bill number, through to delivered; online orders could not be switched off while the order was open. The ODS installer installed into a temp folder, its copy loaded in a POS 0.3.0 and was switched off on POS 0.2.0, and it uninstalled cleanly. No printer was used; the ODS screen itself was not opened in Electron.

Earlier: packaged POS 0.2.0 loads the signed add-on and refuses an altered one; add-on installer installed into a temp folder silently and uninstalled cleanly (the real POS install was not touched).

## Android POS machines

| Check | Result |
|---|---|
| Signed in, swipe the app away and open it again, and after a device restart: still signed in; Lock survives the same | |
| Install the APK for the machine's processor (arm64-v8a or armeabi-v7a) and complete shop setup | |
| A day of billing: speed of adding items and paying (target: under 0.2 s per tap) | |
| Power cut or app killed during a bill: the bill is either complete or not there, numbering has no gap | |
| Sunmi built-in printer (Printer setup > Bluetooth > Built-in printer), a paired Bluetooth printer, a USB printer with an OTG cable (allow it once), a LAN printer on port 9100 | |
| Settings > This device: choose a folder on a USB stick, Copy now, check TiffinPOS-backups on a PC; restore one on Windows | |
| Reports: Download CSV (Download folder) and Print / PDF (Android print screen, Save as PDF) | |
| Install the ODS add-on from a .tiffinaddon file (Settings > This device > Add-ons), turn on online orders, pair with the hub, receive an order with the app in the background | |
| Leave the app in the background for an hour, come back: the POS still answers | |
| USB printer on a phone (Type-C OTG): plug in, Android offers quickPOS, tick Always; the first bill prints after OK without printing again; a second print does not ask | |
| USB printer whose USB side is not the printer class (unbranded 58 mm, Xprinter, Rongta): listed in Printer setup > USB and prints | |
| Bluetooth: Printer setup shows "Bluetooth is off" / "not allowed" with a working button; Pair a new printer opens Android's pairing page; a paired printer with an odd name is listed (last) | |
| Android 17 phone: allow Nearby devices at first start, then Find printers finds a Wi-Fi printer and it prints; refused: the Wi-Fi step shows Allow, which asks again or opens the app's settings | |
| Phone and tablet: the top bar is below the status bar, the keyboard never covers the field typed in (billing search, opening cash, PIN), portrait and landscape | |
| Licence: a fresh install shows Licence needed with this device's id; Start 30-day free trial with a portal account unlocks it; uninstall and reinstall: the same device id, the trial is not offered again; updating a device that already had bills from 0.3.18: 30 days to activate | |
| Hindi and the rupee sign on the built-in or a Bluetooth printer (the app draws them, op "render" in PrinterBridge) | |

Done on the dev PC (2026-10-17): x86_64 emulator (Android 16 type, 16 KB pages). Node 24 runs; 177/184 backend tests pass (the 2 failures are timing on the slow emulator); the app starts the POS and shows the setup screen.

Done on the dev PC (2026-11-30, POS 0.3.18): Android 17 emulator (API 37). Signed 0.3.18 installed over signed 0.3.14; Nearby devices asked at first start (covers Bluetooth and the local network); Find printers found a network printer on the PC (10.0.2.2:9100) and its test page arrived (before the fix the app could not reach any local address); Pair a new printer opens Connected devices; phone portrait (448 x 920 dp) and tablet landscape (1212 x 716 dp) screens checked, top bar clear of the status bar. USB and Bluetooth printing could not be tried on the emulator (no such hardware there).

## iPhone and iPad

| Check | Result |
|---|---|
| Install the signed .ipa (Ad Hoc or TestFlight) on an iPhone and an iPad; first start time; shop setup | |
| A day of billing on an iPhone (portrait) and an iPad (landscape): speed per tap without a JIT | |
| App swiped away during a bill: the bill is complete or not there, numbering has no gap | |
| Leave the app in the background for an hour, come back: the POS still answers (if not, the app says to reopen it) | |
| A Bluetooth LE thermal printer: found in Printer setup without pairing, test page, bill, KOT, cash drawer kick; Hindi and ₹ lines | |
| A Wi-Fi printer on port 9100 (allow Local Network once) | |
| Reports: Download CSV (share sheet, Save to Files) and Print / PDF (AirPrint) | |
| Settings > Backups: choose an iCloud Drive folder, Copy now; restore one on Windows | |
| ODS add-on from a .tiffinaddon file, online order while the app is open | |

Done on CI (Mac, simulator only): see the TiffinPOS-iOS-Test artifact of the iOS workflow.

## Bill designs

| Check | Result |
|---|---|
| Each example design printed on a real 58 mm and 80 mm printer: double-width text, alignment, QR code size and scan (UPI app opens with the right amount) | |
| A shop's own design compared with their old bill | |
| Bill logo on real printers (58 and 80 mm, Posiflex PP8800, a cheap 58 mm): centred, dark enough, print speed, no garbage after the logo | |

## Kitchen tickets (KOT)

| Check | Result |
|---|---|
| Two prep stations on two real printers: a bill with items of both prints one ticket each, only their own items | |
| Cart KOT button, then more items, then billing: the second ticket says ADD-ON KOT 2 and has only the new items | |
| An item removed after sending, and a cleared cart after sending: CANCEL lines print | |
| "With the bill" mode on the receipt printer: bill, then one ticket per station (customer KOT design) | |
| An uploaded .tiffinkot design at 58 and 80 mm looks like its preview | |
| Online order accepted with "print KOT only": no bill; ODS Bill button prints it once, the second time asks a manager | |

## Swiggy and Zomato (UrbanPiper test account)

| Check | Result |
|---|---|
| Hub on an https address; Hub settings: account saved with the pos-int details; Test connection says connected; a store saved on its page | |
| Set up order links: 9 webhooks in Atlas (Settings > Webhooks) pointing at the hub, with the secret header | |
| Send store details and Send menu: store and menu appear in Atlas; the activity list shows UrbanPiper's results | |
| Atlas Developer Tools: Swiggy and Zomato test orders (delivery, pickup, cash, options) appear on the ODS, priced right | |
| Accept (prep time), Ready, reject, cancel: Atlas shows Acknowledged, Food Ready, Cancelled with the reason | |
| Platform cancel and rider updates from Developer Tools reach the ODS | |
| Item sold out in the POS and the store pausing show in Atlas | |
| Swiggy test order: Item out of stock, both choices (change order: number and PIN on the ODS; cancel) | |
| Zomato test order: Customer's number, Rider check; a bulk test order: Ask for another rider | |
| Packaging per item and as a percentage show on the test orders and the POS bill; a menu with 5% and 12% items is taken (tax codes) | |

## Accounting sign-off (CA)
GST rates and inclusive/exclusive treatment, odd-paisa rule, discount before tax, round-off, invoice numbering
and 16-character limit, credit-note treatment, receipt mandatory fields (GSTIN, FSSAI, HSN thresholds), record retention. Bill designs: which parts a design must keep (today: title, number, date, GSTIN, items, GST, total). Reports: GST by rate and HSN summary match what the CA files in GSTR-1 for a real month. Swiggy/Zomato bills: GST on food paid by the platform (section 9(5)), packaging charges, store-funded platform discounts, payment mode OTHER until the platform pays out.

## quickPOS Data Manager (separate app)
| Check | Result |
|---|---|
| Dev build and packaged build (win-unpacked) over a temporary shop: owner-only sign-in, dashboard, all data, bills view only, backup now; view only while a "POS" program runs (automated e2e) | Passed 2026-10-27, Windows 11 dev PC |
| Installer on a PC without the POS: installs per user, opens a backup file from a USB drive (view only) | |
| Installer on a PC with an older POS (e.g. 0.1.1) and real bills: view only with the "update the POS" message, the POS still opens afterwards | |
| With the POS open: switches to view only within a few seconds; back to changes after the POS closes | |
| Restore on a shop PC with the POS closed; then the POS opens with the restored data | |
| Uninstalling it leaves the POS and its data untouched | |

