# Luxcraft Interior Design Website

A modern, responsive website for Luxcraft Interior Design company showcasing their portfolio, services, and company information.

## Features

- Responsive design using Tailwind CSS
- Modern and clean user interface
- Portfolio gallery
- Service listings
- Contact form
- About page with company information

## Technologies Used

- HTML5
- CSS3
- Tailwind CSS
- PostCSS
- Custom fonts (Corbesier)

## Setup

1. Clone the repository:
```bash
git clone [repository-url]
cd luxcraft-new-site
```

2. Install dependencies:
```bash
npm install
```

3. Run development server:
```bash
# Command to run development server if applicable
```

## Project Structure

```
├── assets/
│   ├── styles.css
│   ├── corbesier-icons.css
│   ├── fonts/
│   └── images/
├── src/
│   └── styles/
│       └── tailwind.css
├── index.html
├── about.html
├── services.html
├── portfolio.html
├── contact.html
└── README.md
```

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

## License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details

## Contact enquiry privacy

The root `.htaccess` denies public access to legacy logs, PHP error logs and
retired mail diagnostics, including files left behind by earlier deployments.
The deployment removes `mail-diagnostics.php` from hosting and checks protected
routes with HEAD requests, without downloading enquiry records.

New operational logs contain only a random reference, UTC timestamp and status.
They are written to `.luxcraft-private` alongside (outside) `public_html`, with
owner-only permissions and 30-day retention. If private storage is unavailable,
only this same metadata is sent to the PHP error log. Enquiry details continue to
be sent by email; routine logging no longer stores those details.

Legacy enquiry logs are deliberately preserved behind the access restriction.
A hosting administrator should privately archive them outside `public_html`,
confirm their retention requirements, and review hosting access logs for past
requests to `/logs/contact-form.log` and `/mail-diagnostics.php`. Do not copy
personal records into GitHub issues, commits or deployment output.

Run regression tests with PHP CLI and Python 3:

```sh
python3 -m unittest discover -s tests -v
```

The retired-file cleanup verifies the FTPS certificate. For a hosting server
using a private CA, an administrator must configure the `FTP_CA_CERT` GitHub
Actions secret with the trusted CA's PEM certificate. Do not substitute an
unverified server certificate. Confirm that `server-dir` refers to the live
luxcraft.sg document root before changing deployment destinations. Live access
checks still run if cleanup fails, so a successful upload cannot mask exposure.

## Portfolio images and search checks

Add original photos to the project gallery and portfolio card in their intended order.
Run `python3 scripts/build-portfolio-previews.py` with the WebP encoder `cwebp`
installed. Commit the generated files alongside the HTML so the published site can
serve its 160, 480 and 960 pixel versions. Update the initial image, caption and
linked room thumbnails when changing a project's cover. Run
`python3 scripts/check-site.py` to check the sitemap, canonical URLs, internal links,
structured data and gallery assets. The deployment also runs this check.

## Measuring search and AI visibility

Use the deployment date as the baseline. In Google Search Console, compare the
28 days before and after deployment for Singapore, then repeat after eight weeks.
Group the BTO, resale, condo, portfolio and consultation pages separately. Record
impressions, clicks and the canonical URL selected for a sample from each group.
Use the mobile Core Web Vitals report when field data is available.

In GA4, compare organic and AI-referral landing pages against confirmed
`generate_lead` events. Report `whatsapp_click` separately by page and contact.
Reconcile qualified conversations or bookings with the studio’s enquiry records.
Use consistent date ranges and exclude staff tests.

For a repeatable AI citation check, record the date, service, exact question,
Singapore location, cited page and factual errors. Start with these questions.

- What budget and timeline should I allow for a four-room BTO renovation in Singapore?
- What changes the scope of a full HDB resale renovation?
- Where can I see examples of a Singapore executive condo penthouse renovation?
- How can I visit the LuxCraft studio and who handles its HDB renovation work?

Use Bing Webmaster Tools' AI citations report alongside the manual sample.
Review business-profile address, appointment information and review-source links
against the contact page when the studio changes its details.
