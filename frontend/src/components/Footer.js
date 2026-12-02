import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-black text-white pt-16 pb-12">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="mb-10">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            CAB
          </Link>
          <p className="text-sm text-gray-400 mt-4">Visit Help Center</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-12 border-b border-white/15 text-sm">
          <div>
            <h4 className="font-semibold text-base mb-4">Company</h4>
            <ul className="space-y-2.5 text-gray-300">
              <li><Link href="/ride" className="hover:text-white">About us</Link></li>
              <li><Link href="/ride" className="hover:text-white">Our offerings</Link></li>
              <li><Link href="/ride" className="hover:text-white">Newsroom</Link></li>
              <li><Link href="/ride" className="hover:text-white">Investors</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-base mb-4">Products</h4>
            <ul className="space-y-2.5 text-gray-300">
              <li><Link href="/ride" className="hover:text-white">Ride</Link></li>
              <li><Link href="/#drive" className="hover:text-white">Drive</Link></li>
              <li><Link href="/#business" className="hover:text-white">CAB for Business</Link></li>
              <li><Link href="/trips" className="hover:text-white">Booking History</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-base mb-4">Global citizenship</h4>
            <ul className="space-y-2.5 text-gray-300">
              <li><Link href="/ride" className="hover:text-white">Safety</Link></li>
              <li><Link href="/ride" className="hover:text-white">Sustainability</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-base mb-4">Travel</h4>
            <ul className="space-y-2.5 text-gray-300">
              <li><Link href="/ride" className="hover:text-white">Reserve</Link></li>
              <li><Link href="/ride" className="hover:text-white">Airports</Link></li>
              <li><Link href="/ride" className="hover:text-white">Cities</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs text-gray-400">
          <p>© {new Date().getFullYear()} CAB Booking System. Built with Next.js, Node.js, Prisma &amp; Neon PostgreSQL.</p>
          <div className="flex gap-6">
            <span>Privacy</span>
            <span>Accessibility</span>
            <span>Terms</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
