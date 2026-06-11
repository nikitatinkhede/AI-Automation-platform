import { redirect } from 'next/navigation';
import { APP_ROUTES } from '../lib/routes';

export default function RootPage() {
  redirect(APP_ROUTES.login);
}
