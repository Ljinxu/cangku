import { NavLink, Outlet } from 'react-router-dom';

const navItems = [
  { to: '/products', label: '货物管理' },
  { to: '/inbound', label: '入库' },
  { to: '/outbound', label: '出库' },
  { to: '/inventory', label: '库存总览' },
  { to: '/statistics', label: '统计报表' },
];

function Layout() {
  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">仓库管理系统</h1>
        <nav>
          <ul className="nav-list">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `nav-link${isActive ? ' active' : ''}`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
