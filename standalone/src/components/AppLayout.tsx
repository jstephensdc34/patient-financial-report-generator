import { useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { AppSidebar } from './AppSidebar';
import { PracticeBrand } from './PracticeBrand';
import { Button } from './ui/button';
export function AppLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <div className="flex flex-col md:flex-row min-h-screen bg-background">
    <header className="md:hidden no-print flex items-center justify-between gap-3 p-4 border-b border-border"><PracticeBrand compact /><Button variant="outline" size="icon" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(v => !v)}>{open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}</Button></header>
    <div className={`${open ? 'block' : 'hidden'} md:block no-print`}><AppSidebar /></div>
    <main className="flex-1 min-w-0"><div className="p-4 md:p-8">{children}</div></main>
  </div>;
}
