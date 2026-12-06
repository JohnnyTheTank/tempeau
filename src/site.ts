// Publisher details shown on the legal pages. Fill these in before monetizing the site:
// French law (LCEN, art. 6 III) requires a commercial website to identify its publisher.
// Empty fields are simply not displayed.
export const PUBLISHER = {
  name: '', // nom ou raison sociale
  address: '',
  email: '',
  siren: '', // si entreprise / micro-entreprise
  director: '', // directeur de la publication (souvent la même personne)
};

// Advertising. Leave `client` empty until AdSense (or another network) has approved the site:
// placements then show an empty labelled box of the right size, so the layout never changes.
// `slots` are the ad unit ids created in the AdSense dashboard, one per format.
export const ADS = {
  client: 'ca-pub-7211643487161483',
  // Responsive display units (seatemp-rect / -leader / -rail): they fill the fixed-size box AdSlot reserves.
  slots: { rect: '4376926259', leader: '7166741125', rail: '5317251645' },
};

// Affiliate links (one block per spot page at most). Empty = block not shown.
export const AFFILIATE = {
  bookingAid: '', // Booking.com affiliate id
};
