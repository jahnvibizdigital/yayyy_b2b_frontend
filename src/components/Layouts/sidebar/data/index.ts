import * as Icons from "../icons";

export const NAV_DATA = [
  {
    label: "MAIN MENU",
    items: [
      {
        title: "Dasboard Home",
        url: "/dashboard",
        icon: Icons.HomeIcon,
        items: [],
      },
      {
        title: "Managers Dashboard",
        url: "/managers-dashboard",
        icon: Icons.HomeIcon,
        items: [],
      },
      {
        title: "Users Dashboard",
        url: "/users-dashboard",
        icon: Icons.HomeIcon,
        items: [],
      },
      {
        title: "Social Wall",
        url: "/recognition",
        icon: Icons.SocialWallIcon,
        items: [],
      },
      {
        title: "User Management",
        icon: Icons.User,
        items: [
          {
            title: "Add/Manage Users",
            url: "/users",
          },
          {
            title: "Deleted Users",
            url: "/deletedUsers",
          },
          {
            title: "Add/Manage Teams",
            url: "/teams",
          },
          {
            title: "Deleted Teams",
            url: "/deletedUsers",
          },
          {
            title: "Subscriptions",
            url: "/subscriptions",
          },
        ],
      },
      {
        title: "Broadcast",
        icon: Icons.User,
        items: [
          {
            title: "Polls",
            url: "/polls",
          },
          {
            title: "Surveys",
            url: "/surveys",
          },
          {
            title: "Announcements",
            url: "/announcements",
          },
        ],
      },
      {
        title: "Programs",
        icon: Icons.Alphabet,
        items: [
          {
            title: "View Programs",
            url: "/programs/admin/viewPrograms",
          },
          {
            title: "Create Programs",
            url: "/programs/admin/create",
          },
          {
            title: "Managers View",
            url: "/programs/managers-view",
            icon: Icons.HomeIcon,
            items: [],
          },
          {
            title: "Users View",
            url: "/programs/users-view",
            icon: Icons.HomeIcon,
            items: [],
          },
        ],
      },
      {
        title: "Manage Funds",
        icon: Icons.Money,
        items: [
          {
            title: "Load Points",
            url: "/load-money",
          },
          {
            title: "Budget Allocation",
            url: "/budget-allocation",
          },
          {
            title: "Budget Approval",
            url: "/budget-approval",
          },
          {
            title: "Points Allocation To Users",
            url: "/points-allocation-to-users",
          },
          {
            title: "Points Approval",
            url: "/points-approval",
          },
        ],
      },
      
      {
        title: "Reports",
        icon: Icons.PieChart,
        items: [
          {
            title: "Load Points Report",
            url: "/reports/load-money-report",
          },
          {
            title: "Budget Allocation Report",
            url: "/reports/budget-allocation-report",
          },
          {
            title: "Wallet Transaction Report",
            url: "/reports/wallet-transaction-report",
          },
          {
            title: "Wallet Summary Report",
            url: "/reports/wallet-summary-report",
          },
          {
            title: "Voucher Redeemption Report",
            url: "/reports/voucher-redeemption-report",
          },
        ],
      },
      {
        title: "View Vouchers",
        url: "/viewVouchers",
        icon: Icons.Money,
        items: [],
      },
      {
        title: "Milestones",
        url: "/milestones",
        icon: Icons.Milestones,
        items: [],
      },
      {
        title: "Badges",
        url: "/badges",
        icon: Icons.Badge,
        items: [],
      },
      {
        title: "Appreciations",
        url: "/appreciations/peer-appreciations",
        icon: Icons.Appreciation,
        items: [],
      },
      {
        title: "Send Appreciations",
        url: "/appreciations/admin-appreciations",
        icon: Icons.Appreciation,
        items: [],
      },
      {
        title: "User Transactions",
        url: "/user-transactions",
        icon: Icons.Money,
        items: [],
      },
      {
        title: "Order History",
        url: "/order-history",
        icon: Icons.FourCircle,
        items: [],
      },
      {
        title: "Cash Out",
        url: "/cash-out",
        icon: Icons.Money,
        items: [],
      },
      {
        title: "Departments",
        url: "/departments",
        icon: Icons.Department,
        items: [],
      },
      {
        title: "Designations",
        url: "/designations",
        icon: Icons.Designation,
        items: [],
      },
      {
        title: "Profile",
        url: "/profile",
        icon: Icons.User,
        items: [],
      }
    ],
  },
];
