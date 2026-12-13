import {redirect} from 'next/navigation';
// Hidden section: not available in the admin any more (kept in the code base; content is unchanged in the database).
export default function Hidden(){redirect('/admin')}
