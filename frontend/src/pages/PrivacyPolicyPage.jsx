import { Shield } from 'lucide-react';
import LegalLayout from '../components/LegalLayout';

const sections = [
  { title: 'Information we collect', body: ['Account details you provide: name, email address, business name and description, and a securely hashed password.', 'Booking details: customer name, email, selected service, date and time, notes and chosen avatar.', 'Payout details: account holder name, UPI ID, bank name and IFSC. For bank accounts we store only the last four digits of the account number.'] },
  { title: 'How we use it', body: ['To operate the booking service, send booking confirmations and verification codes, process payments and payouts, and keep the platform secure.', 'We do not sell personal data or use it for third-party advertising.'] },
  { title: 'Service providers', body: ['Payments are processed by Stripe; we never see or store full card numbers. Transactional emails are delivered via Brevo. If you connect Google Calendar, we use Google APIs only to create, update and cancel events for your bookings.'] },
  { title: 'Retention & security', body: ['We keep data for as long as your account is active or as needed to meet legal and accounting duties. Verification codes expire after ten minutes. Data is encrypted in transit and access is restricted.'] },
  { title: 'Your rights', body: ['You can update your profile at any time and request export or deletion of your data by contacting us. Customers can contact the business they booked with, or us, to correct or remove their booking data.'] },
  { title: 'Contact', body: ['Questions about this policy? Email the platform operator at the address listed on the site.'] },
];

export default function PrivacyPolicyPage() {
  return <LegalLayout icon={Shield} title="Privacy Policy" updated="December 2026" intro="BookMe helps independent professionals take bookings and payments. This policy explains what data we handle and why." sections={sections} />;
}
