# Apex Motors

A responsive dealership brochure site for Apex Motors, built with Next.js App Router, Tailwind CSS and three.js.

## Local setup

1. Install Node.js 18.17+.
2. From the project directory, install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Visit [http://localhost:3000](http://localhost:3000). Check code with `npm run lint`, create a production build with `npm run build`, then serve it with `npm start`.

## Deploy to Vercel

1. Push this project to a Git provider.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the detected Next.js framework preset and default build settings.
4. Select **Deploy**. No environment variables are required for the brochure site.

## Content and visual customisation

- **Copy, contact details, inventory, testimonials, FAQs and body types:** edit the exports in [`content.js`](./content.js). `cars` is the single source for inventory, filters and vehicle detail routes; use a unique `slug` for each car.
- **Colours, fonts, layout and motion styling:** edit the CSS variables at the top of [`app/globals.css`](./app/globals.css), then update the component styles below as needed. Racing red is `--red`; the base colours are `--ink` and `--paper`.
- **Homepage:** [`components/highway-home.js`](./components/highway-home.js) contains the text sections, car list, finance calculator, FAQ and car/colour pickers. Its styles, and the dark theme for the other pages, are in [`app/highway.css`](./app/highway.css). Shared site navigation and footer are in [`components/site.js`](./components/site.js).
- **3D highway:** [`components/highway-scene.js`](./components/highway-scene.js) uses three.js to build the car from its parts as you scroll, turn on its lights, then drive it down a night highway. `CARS` holds the settings for each model, `TIME` the scroll timeline and `STOPS` the camera positions. Keep one text section in `highway-home.js` per entry in `STOPS`, in the same order.
- **3D car models:** the three cars are in [`public/models/highway/`](./public/models/highway/). Their licences require attribution, so keep [`CREDITS.md`](./public/models/highway/CREDITS.md) and the credit line above the homepage footer for as long as the cars are used.
- **Header:** keep the header background in `app/highway.css` slightly see-through. A solid one makes some browsers crop the 3D view.
- **Reduced motion and no 3D:** visitors who prefer reduced motion get a normal page with a still car and every section readable. If the 3D view cannot load, the same page appears without the car.
- **Vehicle imagery:** replace image URLs in [`content.js`](./content.js). They currently use Unsplash image endpoints; use licensed, locally stored imagery for production if preferred.

## Routes

- `/` — homepage with the scroll-driven 3D highway
- `/inventory` — filterable and sortable inventory
- `/inventory/[slug]` — vehicle details
- `/about`, `/financing`, `/contact` — dealership information and enquiries
- unmatched routes — branded 404 page

Contact and newsletter forms demonstrate client-side validation and success states. Connect them to a CRM or form endpoint before relying on them to deliver enquiries; submissions are not persisted by this starter.
# ApexMotors
