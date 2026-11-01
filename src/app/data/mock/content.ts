import { Faq, Testimonial } from '../../core/models/catalog.model';

/** `{brand}` is replaced with the configured brand name at render time. */
export const FAQS: Faq[] = [
  { category: 'General', q: 'Which cities does {brand} serve?', a: 'We currently provide home collection and walk-in centres in Bengaluru, Mumbai, Delhi, Gurugram, Hyderabad and Pune, with new cities launching every quarter.' },
  { category: 'General', q: 'Are your labs accredited?', a: 'Yes. All samples are processed in our own NABL-accredited, ISO 15189 certified labs that participate in EQAS external quality programmes.' },
  { category: 'Collection', q: 'What are the service hours for home collection?', a: 'Home collection slots are available from 6:00 AM to 9:00 PM, all seven days. Express collection within 60 minutes is available in most areas.' },
  { category: 'Collection', q: 'Is home sample collection free?', a: 'Home collection is free on orders above ₹999. A nominal ₹99 fee applies to smaller orders.' },
  { category: 'Collection', q: 'Who collects my sample?', a: 'A certified eMedic with 100+ hours of training. They arrive in uniform with a sealed, single-use kit and follow a temperature-controlled chain back to the lab.' },
  { category: 'Booking', q: 'Can I book for my family members?', a: 'Absolutely. Add family members to your profile and assign different tests to each person in a single booking — one visit, one collection.' },
  { category: 'Booking', q: 'Can I cancel or reschedule my booking?', a: 'Yes. Go to My Bookings to reschedule or cancel for free up to 1 hour before your slot. You can also reach us on WhatsApp.' },
  { category: 'Booking', q: 'Do I need a doctor’s prescription?', a: 'No prescription is needed for most tests. A few specialised tests may require one, which we will flag at checkout.' },
  { category: 'Reports', q: 'How soon will I get my reports?', a: 'Most routine tests are reported within 6–12 hours. Each test page shows its expected turnaround time.' },
  { category: 'Reports', q: 'How do I receive my reports?', a: 'Doctor-verified reports are sent to WhatsApp and email, and are always available under Reports in your account.' },
  { category: 'Payments', q: 'What payment methods are accepted?', a: 'UPI, all major debit and credit cards, net banking, and cash or UPI at the time of collection.' },
  { category: 'Payments', q: 'Will I get a tax receipt?', a: 'Yes, an invoice is generated for every booking and can be used for Section 80D preventive health check-up deductions.' },
];

export const TESTIMONIALS: Testimonial[] = [
  { name: 'Ananya R.', city: 'Bengaluru', rating: 5, tag: 'Full Body Essential', text: 'The eMedic arrived 10 minutes early, the prick was genuinely painless and my reports were on WhatsApp before lunch. Feels like a premium service.' },
  { name: 'Rohit S.', city: 'Mumbai', rating: 5, tag: 'Senior Citizen Care', text: 'Booked for both my parents in one go. The collector was patient with my father and explained everything. Reports were neatly organised for each of them.' },
  { name: 'Meera K.', city: 'Hyderabad', rating: 5, tag: 'PCOD Screening', text: 'Loved that a woman phlebotomist was available. The report view highlights what is out of range, which made my doctor visit much easier.' },
  { name: 'Vikram P.', city: 'Delhi', rating: 4, tag: 'Dengue Rapid with CBC', text: 'Needed a dengue test urgently at night. Got an express slot within the hour and the results by morning. Lifesaver.' },
  { name: 'Sana A.', city: 'Gurugram', rating: 5, tag: 'Thyroid Complete', text: 'Clean UI, transparent pricing and no surprise fees. I track my thyroid every quarter here now.' },
  { name: 'Karthik N.', city: 'Pune', rating: 5, tag: "Children's Advanced", text: 'My 6-year-old did not even cry. The eMedic was great with kids, and the price was half of what our hospital quoted.' },
];

export const STATIC_PAGES: Record<string, { title: string; eyebrow: string; body: { h?: string; p: string }[] }> = {
  about: {
    eyebrow: 'Our story',
    title: 'Diagnostics, reimagined around you',
    body: [
      { p: '{brand} was founded on a simple idea: getting a health check should be as effortless as ordering groceries — but with the rigour of a world-class lab.' },
      { h: 'Own labs, own people', p: 'We run our own NABL-accredited labs and train every eMedic in-house. That control lets us promise faster reports and consistent quality.' },
      { h: 'Built for families', p: 'Book for parents, partners and kids in one visit. Track every report in one place, with clear explanations of what each number means.' },
      { h: 'Transparent by default', p: 'No hidden fees. What you see at checkout is what you pay — and we will always tell you how long your report will take.' },
    ],
  },
  contact: {
    eyebrow: 'We are here to help',
    title: 'Contact us',
    body: [
      { h: 'Customer care', p: 'Call {phone} between 6 AM and 10 PM, every day.' },
      { h: 'WhatsApp', p: 'Message us any time for bookings, rescheduling or report queries.' },
      { h: 'Email', p: 'Write to {email} and we will reply within 4 working hours.' },
      { h: 'Corporate & doctors', p: 'For corporate wellness programmes or doctor partnerships, email partners@ with your requirement.' },
    ],
  },
  privacy: {
    eyebrow: 'Legal',
    title: 'Privacy policy',
    body: [
      { p: 'Your health data is yours. {brand} collects only what is needed to deliver your tests and reports, and never sells personal data.' },
      { h: 'What we collect', p: 'Contact details, addresses, patient details you add, and test results generated by our labs.' },
      { h: 'How we protect it', p: 'Reports are encrypted at rest and in transit. Access is limited to you and the clinicians who verify your results.' },
      { h: 'Your choices', p: 'You can download or delete your data at any time from your profile or by contacting support.' },
    ],
  },
  terms: {
    eyebrow: 'Legal',
    title: 'Terms of service',
    body: [
      { p: 'By booking with {brand} you agree to these terms. Please read them carefully.' },
      { h: 'Bookings', p: 'Slots are subject to availability. Free cancellation is available until 1 hour before the scheduled slot.' },
      { h: 'Reports', p: 'Reports are for clinical reference and should be interpreted by a qualified medical practitioner.' },
      { h: 'Payments & refunds', p: 'Refunds for cancelled bookings are processed to the original payment method within 5–7 working days.' },
    ],
  },
};
