import { FileText } from 'lucide-react';
import LegalLayout from '../components/LegalLayout';

const sections = [
  { title: 'Using BookMe', body: ['You must provide accurate information and keep your credentials secure. You are responsible for all activity on your account and for the services you offer through your booking page.'] },
  { title: 'Bookings', body: ['Providers set their own services, availability, prices and cancellation practices. BookMe is a technology platform and is not a party to the agreement between a provider and their customer.'] },
  { title: 'Payments & fees', body: ['Paid bookings are collected through Stripe. A platform fee (currently 10%) is deducted from each paid booking and the remainder is credited to the provider\'s wallet.', 'Withdrawals are subject to a minimum amount and manual review. Refunds to customers are handled by the provider through their payment dashboard.'] },
  { title: 'Acceptable use', body: ['Do not use BookMe for unlawful activity, to send spam, to impersonate others or to interfere with the service. We may suspend accounts that violate these terms.'] },
  { title: 'Availability & liability', body: ['We work to keep the service reliable but provide it "as is" without warranties. To the extent permitted by law, we are not liable for indirect or consequential losses arising from use of the service.'] },
  { title: 'Changes', body: ['We may update these terms from time to time. Continued use after changes means you accept the revised terms.'] },
];

export default function TermsOfServicePage() {
  return <LegalLayout icon={FileText} title="Terms of Service" updated="December 2026" intro="By creating an account or booking through a BookMe page you agree to these terms." sections={sections} />;
}
