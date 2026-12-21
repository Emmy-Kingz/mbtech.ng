// Legal documents shown in the site footer modal. Content is trusted, static text (escaped on render).
// Each section: { h: heading, p: [paragraphs], ul: [bullets] }.
// DRAFTED FOR REVIEW: operational promises here (retention periods, refund timelines, response times)
// must match what MBTECH NG actually does. Have a Nigerian lawyer review before relying on this.

const CONTACT = 'support@mbtech.ng';
const PHONE = '+234 708 467 2771';
const UPDATED = 'December 19, 2026';

export const LEGAL = {
  privacy: {
    icon: 'shield',
    title: 'Privacy Policy',
    updated: UPDATED,
    intro: `This policy explains how Mesobest Technology NG ("MBTECH NG", "we", "us") collects, uses, shares and protects your personal data when you use mbtech.com.ng and our related services, in line with the Nigeria Data Protection Act 2023 (NDPA). We are the data controller for the information described below.`,
    sections: [
      {
        h: '1. Who we are',
        p: [`MBTECH NG is operated by Mesobest Technology NG, based in Ikorodu, Lagos State, Nigeria. For any privacy question or request, contact us at ${CONTACT} or on WhatsApp at ${PHONE}.`],
      },
      {
        h: '2. What we collect',
        ul: [
          'Order and enrollment details: your name, email address, phone number, delivery address (store orders), the items or courses you chose, order total, payment method and order reference.',
          'Account details: your name, email address and sign-in credentials if you create an account. Passwords are handled by Google Firebase Authentication; we never see or store your password in readable form.',
          'Talent network and request forms: your name, email, phone number, skills, availability status, the opportunity you applied for, and any text you write in a request.',
          'Messages: details you send us by WhatsApp or through the contact form.',
          'Technical data: an anonymous device identifier used to attribute orders, basic browser information, and, only if you accept analytics, usage data such as pages viewed (see section 7).',
        ],
        after: [`We do not collect or store your card number, card PIN or bank login. Card payments are handled directly by Paystack.`],
      },
      {
        h: '3. Why we use your data and our legal basis',
        ul: [
          'To process orders and enrollments, deliver products and services, and provide support. Basis: performance of a contract with you.',
          'To issue receipts, keep financial and tax records and respond to lawful requests. Basis: legal obligation.',
          'To match you with internships, jobs and gigs and to contact you about opportunities you applied for. Basis: your consent and our contract with you.',
          'To keep the platform secure, prevent fraud and fix problems. Basis: our legitimate interests.',
          'To measure and improve the website through analytics. Basis: your consent, which you can withdraw at any time.',
          'To send you news, offers or marketing emails. Basis: your consent. Every marketing message includes a way to opt out.',
        ],
      },
      {
        h: '4. Who we share data with',
        p: ['We do not sell your personal data. We share it only with service providers who help us run MBTECH NG, and only as needed:'],
        ul: [
          'Google Firebase (Google LLC): authentication and our database, where orders, leads and account records are stored.',
          'Paystack: payment processing when you choose to pay by card or bank through Paystack.',
          'WhatsApp (Meta): when you choose to place an order or send a message through WhatsApp.',
          'Google Analytics and Meta Pixel: only if you accept analytics cookies.',
          'Email delivery providers we use to send order updates or newsletters.',
          'GitHub Pages: hosts the website files. It may log technical request data such as IP addresses.',
          'Employers, partners and trainers: your talent profile is shared with an organisation only for an opportunity you applied for or agreed to be considered for.',
          'Professional advisers, regulators, courts or law enforcement when the law requires it.',
        ],
      },
      {
        h: '5. International transfers',
        p: [`Our providers (including Google, Paystack, Meta and GitHub) may process data on servers outside Nigeria. Where that happens we rely on appropriate safeguards required by the NDPA, such as contractual protections and the providers' security and compliance commitments.`],
      },
      {
        h: '6. How long we keep your data',
        ul: [
          'Orders, enrollments and payment records: up to 6 years, for accounting, tax and dispute purposes.',
          'Talent network profiles and requests: up to 24 months from your last interaction, or until you ask us to delete them.',
          'Account records: for as long as your account is open, then deleted or anonymised within a reasonable period after closure, unless the law requires us to keep it.',
          'Marketing preferences: until you opt out.',
        ],
        after: ['When data is no longer needed we delete it or anonymise it.'],
      },
      {
        h: '7. Cookies and similar technologies',
        p: ['We use a small amount of browser storage that is necessary for the site to work: your shopping cart, your cookie choice, and a short timer that limits how often the contact form can be submitted. These do not track you across sites.'],
        ul: [
          'Analytics cookies (Google Analytics and Meta Pixel) load only after you click Accept on our cookie banner. If you click Decline, they never load.',
          'To change your mind, clear this site\'s data in your browser settings; the banner will appear again on your next visit.',
        ],
      },
      {
        h: '8. Your rights',
        p: ['Under the NDPA you have the right to:'],
        ul: [
          'be informed about how your data is used and ask for a copy of it;',
          'have inaccurate data corrected and, in many cases, have your data deleted;',
          'object to or ask us to restrict certain processing, including direct marketing;',
          'withdraw consent at any time (this does not affect processing done before you withdrew);',
          'receive your data in a commonly used format and ask us to transfer it where applicable;',
          'not be subject to a decision based solely on automated processing that significantly affects you.',
        ],
        after: [`To use any right, email ${CONTACT} or message us on WhatsApp. We may need to verify your identity first, and we aim to respond within 30 days. If you are unhappy with our response, you may complain to the Nigeria Data Protection Commission (NDPC).`],
      },
      {
        h: '9. Security',
        p: ['We use measures appropriate to the risk: encrypted connections (HTTPS), access controls so that only authorised staff can view orders and customer records, and reputable infrastructure providers. No online service is completely secure. If a breach affects your rights and freedoms we will notify you and the NDPC as the law requires.'],
      },
      {
        h: '10. Children',
        p: ['Our services are intended for people aged 18 and over. Under-18s may use the Academy only with a parent or guardian\'s involvement and consent. If you believe a child has given us personal data without consent, contact us and we will delete it.'],
      },
      {
        h: '11. Links to other sites',
        p: ['Our site may link to social media, payment pages and partner sites. We are not responsible for their privacy practices; please read their policies.'],
      },
      {
        h: '12. Changes to this policy',
        p: [`We may update this policy from time to time. The "Last updated" date above shows the latest version. Significant changes will be highlighted on the site.`],
      },
    ],
  },

  terms: {
    icon: 'file-text',
    title: 'Terms of Service',
    updated: UPDATED,
    intro: `These terms are the agreement between you and Mesobest Technology NG ("MBTECH NG", "we", "us") for using mbtech.com.ng and buying or enrolling in anything we offer. By using the site, placing an order or enrolling, you agree to them. If you do not agree, please do not use the platform.`,
    sections: [
      {
        h: '1. Who can use MBTECH NG',
        p: ['You must be at least 18 years old, or have the consent and supervision of a parent or guardian. You agree to give accurate information and to keep your account details confidential. You are responsible for activity under your account.'],
      },
      {
        h: '2. What we offer',
        ul: [
          'MBTECH Academy: training courses in digital and technical skills.',
          'MBTECH Store: gadgets, solar equipment and related products, plus services such as installations and assignment support.',
          'MBTECH Connect: a talent network that links people with internships, NYSC placements, freelance gigs and jobs.',
        ],
        p: ['Descriptions, images and specifications are provided in good faith. Colours and packaging can vary slightly from what is shown.'],
      },
      {
        h: '3. Orders, prices and payment',
        ul: [
          'All prices are in Nigerian Naira (₦) and may change without notice. The price that applies is the one shown at checkout.',
          'An order is an offer from you. It becomes a contract when we confirm it (for example by email or WhatsApp) and, for card payments, when your payment is verified.',
          'You can pay by card or bank through Paystack, or by bank transfer after placing your order on WhatsApp. Send us your order reference so we can match your payment.',
          'We may cancel or refuse an order if an item is unavailable, a price was shown in error, we suspect fraud, or we cannot deliver to your location. If we cancel after you have paid, you will be refunded in full.',
        ],
      },
      {
        h: '4. Delivery of products',
        ul: [
          'We deliver nationwide. Cost and timing depend on your location and are confirmed with you before dispatch.',
          'You must provide a complete and correct delivery address and a reachable phone number.',
          'Risk in the goods passes to you on delivery. Please check items on arrival and report any visible damage or defect within 48 hours.',
          'Manufacturer warranties, where offered, are subject to the manufacturer\'s own terms.',
        ],
      },
      {
        h: '5. Academy rules',
        ul: [
          'Course fees must be paid in full, or according to any written instalment plan we agree with you, before classes begin.',
          'Start dates, schedules and trainers may change. If we cancel or reschedule a class and you cannot attend the new date, you may transfer to another cohort or request a refund under our Refund Policy.',
          'Certificates are issued only when you meet the attendance, assessment and payment requirements stated for the course.',
          'Course materials, recordings and projects we provide are for your personal learning. Do not copy, resell, publish or share them without our written permission.',
          'Be respectful to trainers and other students. We may suspend or end access, without refund, for harassment, cheating, sharing account access or disrupting classes.',
        ],
      },
      {
        h: '6. Services and assignment support',
        p: ['Installations are subject to a site assessment and a written or WhatsApp quote that you accept before work starts. Assignment and project support is provided as tutoring, guidance and reference help to support your learning. You are responsible for following your school\'s or employer\'s academic integrity and conduct rules and for how you use the work.'],
      },
      {
        h: '7. MBTECH Connect (talent network)',
        ul: [
          'Joining the network does not guarantee an interview, placement or income.',
          'We introduce candidates and opportunities but are not your employer or the employer\'s agent. Any engagement is between you and the organisation, under their terms.',
          'You confirm that the information in your profile is true. We may remove profiles that are misleading or abusive.',
          'Never pay anyone to secure an opportunity listed through us. Report suspicious requests to us immediately.',
        ],
      },
      {
        h: '8. Acceptable use',
        p: ['You agree not to:'],
        ul: [
          'break any law or infringe anyone\'s rights;',
          'attempt to gain unauthorised access to our systems, other users\' accounts or data;',
          'introduce malware, scrape the site at scale, or disrupt its operation;',
          'submit false orders, abusive messages or fraudulent payment details;',
          'use the platform to harass, defraud or mislead others.',
        ],
      },
      {
        h: '9. Intellectual property',
        p: ['The MBTECH NG name, logo, website design, course content and other materials belong to us or our licensors and are protected by law. You receive a limited, personal, non-transferable licence to use them as intended. Third-party trademarks and product images belong to their owners.'],
      },
      {
        h: '10. Disclaimers',
        p: ['We work hard to keep the platform accurate and available, but it is provided "as is" and "as available". We do not promise that it will be uninterrupted or error-free, or that any course will lead to a particular job, certification or income. Nothing in these terms limits any right you have under Nigerian consumer protection law, including the Federal Competition and Consumer Protection Act 2018, that cannot lawfully be limited.'],
      },
      {
        h: '11. Limitation of liability',
        p: ['To the extent the law allows, we are not liable for indirect or consequential losses (such as lost profit or opportunity), or for losses caused by events beyond our reasonable control. Our total liability for any claim relating to an order or enrollment is limited to the amount you paid us for that order or enrollment. We do not exclude liability for death or personal injury caused by negligence, fraud, or anything else that cannot be excluded by law.'],
      },
      {
        h: '12. Suspension and termination',
        p: ['You may stop using MBTECH NG at any time. We may suspend or end your access if you break these terms or the law. Sections that by their nature should continue (such as intellectual property, disclaimers and liability) survive termination.'],
      },
      {
        h: '13. Privacy and refunds',
        p: ['Our Privacy Policy explains how we handle your data, and our Refund Policy explains when you can get your money back. Both form part of these terms.'],
      },
      {
        h: '14. Governing law and disputes',
        p: ['These terms are governed by the laws of the Federal Republic of Nigeria. If you have a complaint, please contact us first so we can try to resolve it informally. If we cannot, the courts of Lagos State have jurisdiction, without affecting any right you have to approach a consumer protection authority.'],
      },
      {
        h: '15. Changes and contact',
        p: [`We may update these terms from time to time; the version published here applies from its "Last updated" date. Continued use after a change means you accept it. Questions? Email ${CONTACT} or WhatsApp ${PHONE}.`],
      },
    ],
  },

  refund: {
    icon: 'refresh-ccw',
    title: 'Refund Policy',
    updated: UPDATED,
    intro: `We want you to be happy with what you buy from MBTECH NG. This policy explains when you can get a refund or return. It does not affect any rights you have under Nigerian consumer protection law.`,
    sections: [
      {
        h: '1. Academy courses',
        ul: [
          'You can request a refund within the first 7 days after enrollment, as long as you have not accessed more than 20% of the course (lessons, sessions or materials).',
          'After 7 days, or once more than 20% has been accessed, course fees are not refundable. If you cannot continue, you may ask to defer to a later cohort; this is at our discretion.',
          'If we cancel a course or cohort, or cannot deliver it as advertised, you may choose a full refund or a transfer to another cohort.',
          'Certificates, if already issued, cannot be refunded.',
        ],
      },
      {
        h: '2. Store products',
        ul: [
          'Physical items can be returned within 7 days of delivery if they are defective or not as described.',
          'Please contact us within 48 hours of delivery if the item arrives damaged, and include clear photos or a short video. This helps us act quickly and make claims with couriers.',
          'Returned items must be in their original packaging with all accessories, and must not have been misused, physically damaged by you, tampered with or repaired by anyone else.',
          'We will repair, replace or refund a confirmed defective item, depending on availability and what you prefer.',
          'Change-of-mind returns are not accepted for opened electronics, SIM-locked or activated devices, or solar equipment that has been installed.',
          'Manufacturer warranties are handled under the manufacturer\'s terms; we will help you make a claim where we can.',
        ],
      },
      {
        h: '3. Services',
        ul: [
          'Installations and assignment or project support are non-refundable once delivered.',
          'If we have not started the work, you may cancel for a full refund. If work has started, we may keep a fair amount for work already done and materials already purchased for you.',
          'If a service was not delivered as agreed and we cannot put it right within a reasonable time, we will refund the affected part.',
        ],
      },
      {
        h: '4. Payment problems',
        ul: [
          'If you were charged twice or your payment went through but we have not confirmed your order, send us your order reference and payment proof. We will correct it or refund the extra amount.',
          'If a payment fails, any amount debited by your bank is normally returned by your bank or Paystack within a few business days.',
        ],
      },
      {
        h: '5. How to request a refund or return',
        ul: [
          `Email ${CONTACT} or WhatsApp ${PHONE} with your order reference (it starts with MB-), your name, and the reason.`,
          'Add photos or video for damaged or defective items.',
          'We will reply with a decision, usually within 2 business days, and tell you how to return an item if needed.',
        ],
      },
      {
        h: '6. How refunds are paid',
        ul: [
          'Approved refunds go back to the original payment method, or by bank transfer to an account in your name if you paid by transfer.',
          'Refunds are normally processed within 7 to 14 business days of approval. Your bank may take additional time to show them.',
          'Delivery fees are refunded only when the return is due to our error or a defective or wrong item. Payment processor fees may not be recoverable in other cases.',
        ],
      },
      {
        h: '7. Contact',
        p: [`Questions about this policy? Email ${CONTACT} or WhatsApp ${PHONE}. Last updated ${UPDATED}.`],
      },
    ],
  },
};
