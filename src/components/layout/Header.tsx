import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogIn, LogOut, User, UserCog, Shield, Crown, Menu, FileText, Lightbulb, MessagesSquare, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

// Links do topo: a barra no desktop e o menu lateral no celular usam a mesma lista.
// No celular o menu lateral também leva a conta (perfil, admin, entrar/sair), então
// o topo fica só com o logo e um botão.
const NAV: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Posts', icon: FileText },
  { to: '/forum', label: 'Fórum', icon: MessagesSquare },
  { to: '/suggestions', label: 'Sugestões', icon: Lightbulb },
  { to: '/about', label: 'Sobre', icon: User },
  { to: '/prime', label: 'Prime', icon: Crown },
];

const menuItem = 'flex h-12 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors';
const menuItemIdle = 'text-muted-foreground hover:bg-muted/40 hover:text-foreground';
const menuItemActive = 'bg-primary/10 text-primary';

/** A home lista os posts, então um post aberto também conta como "Posts". */
function isActive(to: string, pathname: string) {
  if (to === '/') return pathname === '/' || pathname.startsWith('/posts');
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function Header() {
  // CORREÇÃO 1: Removido 'profile', agora usamos apenas o 'user'
  const { user, isAdmin, isMember, signOut } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const roleLabel = isAdmin ? 'Administrador' : isMember ? 'Membro' : 'Leitor';
  const initials = user?.username?.slice(0, 2).toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        
        {/* LOGO ATUALIZADA AQUI */}
        <Link to="/" className="flex shrink-0 items-center gap-2 group">
          <img 
            src="/assets/logo.png" 
            alt="RatHole Logo" 
            className="h-11 w-auto transition-transform group-hover:scale-105"
          />
          <span className="font-mono font-semibold text-lg">
            Rat<span className="text-primary">Hole</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {NAV.map(({ to, label }) =>
            to === '/prime' ? (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                <Crown className="h-3.5 w-3.5" />
                {label}
              </Link>
            ) : (
              <Link
                key={to}
                to={to}
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                {label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-4">
          {/* desktop: a conta fica no avatar */}
          <div className="hidden md:block">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full p-0">
                  <Avatar className="h-9 w-9 border border-border">
                    {/* CORREÇÃO 2: Usando user.avatar_url e user.username */}
                    <AvatarImage src={user.avatar_url || ''} alt={user.username} />
                    <AvatarFallback className="bg-primary/10 text-primary font-mono text-sm">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 mt-2">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex items-center gap-3 p-1">
                    <Avatar className="h-8 w-8 border border-border">
                      <AvatarImage src={user.avatar_url || ''} />
                      <AvatarFallback className="bg-primary/10 text-primary font-mono text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col space-y-0.5">
                      <span className="text-sm font-medium">{user.username}</span>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                        {roleLabel}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                
                <DropdownMenuSeparator />
                
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin" className="cursor-pointer flex items-center">
                      <Shield className="mr-2 h-4 w-4" />
                      Painel Admin
                    </Link>
                  </DropdownMenuItem>
                )}
                
                <DropdownMenuItem asChild>
                  <Link to="/prime" className="cursor-pointer flex items-center">
                    <Crown className="mr-2 h-4 w-4" />
                    Prime
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link to="/profile" className="cursor-pointer flex items-center">
                    <User className="mr-2 h-4 w-4" />
                    Meu Perfil
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />
                
                <DropdownMenuItem 
                  onClick={signOut} 
                  className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link to="/login">
                <LogIn className="h-4 w-4" />
                Entrar
              </Link>
            </Button>
          )}
          </div>

          {/* celular: links e conta ficam juntos num menu lateral */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-10 w-10 md:hidden" aria-label="Abrir menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-[min(20rem,85vw)] flex-col gap-0 border-border/60 p-0">
              <SheetHeader className="border-b border-border/50 px-5 py-4 text-left">
                <SheetTitle className="font-mono text-base">
                  <span className="text-muted-foreground">~/</span>menu
                </SheetTitle>
                <SheetDescription className="sr-only">Navegação do site e conta</SheetDescription>
              </SheetHeader>

              {user && (
                <div className="flex items-center gap-3 border-b border-border/50 px-5 py-4">
                  <Avatar className="h-10 w-10 border border-border">
                    <AvatarImage src={user.avatar_url || ''} alt={user.username} />
                    <AvatarFallback className="bg-primary/10 text-primary font-mono text-sm">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-col space-y-0.5">
                    <span className="truncate text-sm font-medium">{user.username}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {roleLabel}
                    </span>
                  </div>
                </div>
              )}

              <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
                {NAV.map(({ to, label, icon: Icon }) => {
                  const active = isActive(to, pathname);
                  return (
                    <Link
                      key={to}
                      to={to}
                      onClick={closeMenu}
                      aria-current={active ? 'page' : undefined}
                      className={`${menuItem} ${active ? menuItemActive : menuItemIdle}`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </Link>
                  );
                })}

                {user && (
                  <>
                    <div className="my-2 border-t border-border/50" />
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={closeMenu}
                        aria-current={isActive('/admin', pathname) ? 'page' : undefined}
                        className={`${menuItem} ${isActive('/admin', pathname) ? menuItemActive : menuItemIdle}`}
                      >
                        <Shield className="h-4 w-4" />
                        Painel Admin
                      </Link>
                    )}
                    <Link
                      to="/profile"
                      onClick={closeMenu}
                      aria-current={isActive('/profile', pathname) ? 'page' : undefined}
                      className={`${menuItem} ${isActive('/profile', pathname) ? menuItemActive : menuItemIdle}`}
                    >
                      <UserCog className="h-4 w-4" />
                      Meu Perfil
                    </Link>
                  </>
                )}
              </nav>

              <div className="border-t border-border/50 p-3">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      signOut();
                    }}
                    className={`${menuItem} w-full text-destructive hover:bg-destructive/10`}
                  >
                    <LogOut className="h-4 w-4" />
                    Sair
                  </button>
                ) : (
                  <Button asChild className="h-11 w-full gap-2">
                    <Link to="/login" onClick={closeMenu}>
                      <LogIn className="h-4 w-4" />
                      Entrar
                    </Link>
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}