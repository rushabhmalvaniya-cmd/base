// import { Link, useLocation } from 'react-router-dom';
// import { LogOut } from 'lucide-react';
// import {
//   Sidebar,
//   SidebarContent,
//   SidebarFooter,
//   SidebarGroup,
//   SidebarGroupContent,
//   SidebarGroupLabel,
//   SidebarHeader,
//   SidebarMenu,
//   SidebarMenuButton,
//   SidebarMenuItem,
//   SidebarRail,
// } from '@/components/ui/sidebar';
// import { NAV, ROLE_LABELS } from '@/config/roles';

// export default function AppSidebar({ user, onLogout }) {
//   const { pathname } = useLocation();
//   const base = `/${user.role}`;
//   const items = NAV[user.role] ?? [];

//   const isActive = (slug) =>
//     slug === '' ? pathname === base : pathname.startsWith(`${base}/${slug}`);

//   return (
//     <Sidebar collapsible="icon">
//       <SidebarHeader>
//         <SidebarMenu>
//           <SidebarMenuItem>
//           <SidebarMenuButton size="lg" render={<Link to={base} />}>
//   <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary p-1">
//     <img
//       src="/logo.png"
//       alt="Botrus"
//       className="size-full object-contain "
//     />
//   </div>
//   <div className="grid flex-1 text-left text-sm leading-tight">
//     <span className="truncate font-semibold">Botrus Workspace</span>
//     <span className="truncate text-xs text-muted-foreground">
//       {ROLE_LABELS[user.role]}
//     </span>
//   </div>
// </SidebarMenuButton>
//           </SidebarMenuItem>
//         </SidebarMenu>
//       </SidebarHeader>

//       <SidebarContent>
//         <SidebarGroup>
//           <SidebarGroupLabel>Menu</SidebarGroupLabel>
//           <SidebarGroupContent>
//             <SidebarMenu>
//               {items.map((item) => (
//                 <SidebarMenuItem key={item.slug || 'home'}>
//                   <SidebarMenuButton
//                     render={<Link to={item.slug ? `${base}/${item.slug}` : base} />}
//                     isActive={isActive(item.slug)}
//                     tooltip={item.label}
//                   >
//                     <item.icon />
//                     <span>{item.label}</span>
//                   </SidebarMenuButton>
//                 </SidebarMenuItem>
//               ))}
//             </SidebarMenu>
//           </SidebarGroupContent>
//         </SidebarGroup>
//       </SidebarContent>

//       <SidebarFooter>
//         <div className="px-2 py-1 text-xs group-data-[collapsible=icon]:hidden">
//           <p className="truncate font-medium text-sidebar-foreground">{user.name}</p>
//           <p className="truncate text-muted-foreground">{user.email}</p>
//         </div>
//         <SidebarMenu>
//           <SidebarMenuItem>
//             <SidebarMenuButton variant="outline" tooltip="Log out" onClick={onLogout}>
//               <LogOut />
//               <span>Log out</span>
//             </SidebarMenuButton>
//           </SidebarMenuItem>
//         </SidebarMenu>
//       </SidebarFooter>
//       <SidebarRail />
//     </Sidebar>
//   );
// }

import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, Moon, Sun, User } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import { NAV, ROLE_LABELS } from '@/config/roles';

export default function AppSidebar({ user, onLogout }) {
  const { pathname } = useLocation();
  const base = `/${user.role}`;
  const items = NAV[user.role] ?? [];

  const [isDark, setIsDark] = useState(() =>
    typeof window !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const isActive = (slug) =>
    slug === '' ? pathname === base : pathname.startsWith(`${base}/${slug}`);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link to={base} />}>
              <div className="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary p-1">
                <img
                  src="/logo.png"
                  alt="Botrus"
                  className="size-full object-contain"
                />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">Botrus Workspace</span>
                <span className="truncate text-xs text-muted-foreground">
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.slug || 'home'}>
                  <SidebarMenuButton
                    render={<Link to={item.slug ? `${base}/${item.slug}` : base} />}
                    isActive={isActive(item.slug)}
                    tooltip={item.label}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          {/* Profile Link */}
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link to={`${base}/profile`} />}
              isActive={pathname === `${base}/profile`}
              tooltip="Profile"
            >
              <User />
              <div className="grid flex-1 text-left text-xs leading-tight">
                <span className="truncate font-medium text-sidebar-foreground">
                  {user.name}
                </span>
                <span className="truncate text-muted-foreground">
                  {user.email}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>

          {/* Theme Toggle */}
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => setIsDark((prev) => !prev)}
            >
              {isDark ? <Sun /> : <Moon />}
              <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>

          {/* Logout */}
          <SidebarMenuItem>
            <SidebarMenuButton variant="outline" tooltip="Log out" onClick={onLogout}>
              <LogOut />
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}