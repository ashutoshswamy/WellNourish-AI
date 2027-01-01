import { Metadata } from 'next';
import { HomeClient } from './HomeClient';

const description =
  "Free AI meal planner: enter your goal, diet and allergies and get a personalized 7-day meal plan with calories, macros, recipes and a grocery list.";

export const metadata: Metadata = {
  title: { absolute: "Free AI Meal Planner with Grocery List | WellNourish AI" },
  description,
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "WellNourish AI",
    url: "https://wellnourishai.ashutoshswamy.in",
    title: "Free AI Meal Planner with Grocery List | WellNourish AI",
    description,
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "WellNourish AI, a free AI meal planner" }],
  },
  alternates: {
    canonical: "https://wellnourishai.ashutoshswamy.in",
  },
};

export default function Home() {
  const url = "https://wellnourishai.ashutoshswamy.in";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        "name": "WellNourish AI",
        "url": url,
        "publisher": { "@id": `${url}/#org` },
      },
      {
        "@type": "Organization",
        "@id": `${url}/#org`,
        "name": "WellNourish AI",
        "url": url,
        "logo": `${url}/android-chrome-512x512.png`,
        "founder": {
          "@type": "Person",
          "name": "Ashutosh Swamy",
          "url": "https://ashutoshswamy.in",
          "sameAs": [
            "https://github.com/ashutoshswamy",
            "https://linkedin.com/in/ashutoshswamy",
            "https://x.com/ashutoshswamy_",
          ],
        },
      },
      {
        "@type": "WebApplication",
        "name": "WellNourish AI",
        "url": url,
        "description": description,
        "applicationCategory": "HealthApplication",
        "operatingSystem": "Any (web browser)",
        "image": `${url}/og-image.jpg`,
        "publisher": { "@id": `${url}/#org` },
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "USD"
        },
        "featureList": [
          "7-Day Personalized Meal Plans",
          "AI Macro Calculation",
          "Allergy-Conscious Recipes",
          "Single-Meal Swaps",
          "Auto-Generated Grocery Lists"
        ]
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <HomeClient />
    </>
  );
}
