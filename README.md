# EventUp

What's on, from sunset to sunrise. Find something to go to, and join in with live polls and questions while you're there.

The home page is one night. Scrolling moves the hour, the light and the photos together. The colours of the sky are in `lib/sky.ts`.

- **Going to something** only takes a name. Running something takes an email and password.
- **The room** on each event's page has polls and questions that update every few seconds. Each vote is a raised hand.
- **The big screen** (`/e/<event>/screen`) shows the open poll and a QR code, for a projector.

## Run it

```bash
npm install
npm run dev
```

It opens on http://localhost:3004 and keeps everything in `data/eventup.sqlite`. Six example events are added the first time. They come round again every four weeks.

## Put it online

It needs one thing: a [Turso](https://turso.tech) database, set with `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.

## Good to know

- Rules such as "one vote each", "only the host can close a poll" and "no more people than places" are part of the database commands in `app/actions.ts`, so they hold however a request is made.
- Emails aren't checked by sending a message, and there is no "forgot my password" yet. Both need an email service.
- Tickets with a price are paid at the door. No payments are taken.
- People choose from the photos in `public/photos` when they add an event. Uploading their own needs a file store.

## Photos

All from [Unsplash](https://unsplash.com/license), free to use. Two were made a little brighter, and the bridge a little darker.

- `sunset` by Namnso Ukpanah, https://unsplash.com/photos/6UqJTfoXIq8
- `drums` by Ayoola Salako, https://unsplash.com/photos/-CbZOW9jowM
- `stage` by Gbenga Onalaja, https://unsplash.com/photos/JONgZr78x-U
- `cook` by Evgeniy Smersh, https://unsplash.com/photos/FDmkugolVAA
- `grill` by Iulian Aghei, https://unsplash.com/photos/q_xW-2ICvfA
- `screens` by Mohammad Rahmani, https://unsplash.com/photos/_Fx34KeqIEw
- `headphones` by Jefferson Santos, https://unsplash.com/photos/9SoCnyQmkzI
- `pots` by Nijwam Swargiary, https://unsplash.com/photos/2fU3jL_m0KQ
- `clay` by Anne Nygård, https://unsplash.com/photos/r_b9KWGWOo0
- `bridge` by Ben Iwara, https://unsplash.com/photos/ri22VY7Cm8U
- `runner` by Scott Moon, https://unsplash.com/photos/dirjFXPH6qw
- `mic` by Matthias Wagner, https://unsplash.com/photos/QrqeusbpFMM
- `room` by Kane Reinholdtsen, https://unsplash.com/photos/LETdkk7wHQk
