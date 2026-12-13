import {
  LayoutDashboard,
  BarChart3,
  UploadCloud,
  Table2,
  ShieldCheck,
  History,
  BookOpen,
  HelpCircle,
  Users,
  FileSpreadsheet,
  FileWarning,
} from 'lucide-react';

export const NAVIGATION_GROUPS = [
  {
    id: 'home',
    title: 'Overview',
    items: [
      {
        id: 'overview-dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        defaultExpanded: true,
        subItems: [
          {
            id: 'summary-1',
            label: 'Summary 1',
            path: '/overview/summary-1',
            description: 'SOA reconciliation summary per cedant, treaty, and currency (Summary V1)',
          },
          {
            id: 'summary-2',
            label: 'Summary 2',
            path: '/overview/summary-2',
            description: 'Executive analytics summary of validated premium & claim treaties (Summary V2)',
          },
        ],
      },
      {
        id: 'analytics',
        label: 'Monitoring Data',
        path: '/analytics',
        icon: BarChart3,
        description: 'Operational overview, submission throughput, and ETL processing metrics',
      },
    ],
  },
  {
    id: 'bordero',
    title: 'Bordereau',
    items: [
      {
        id: 'upload',
        label: 'Upload Bordereau',
        path: '/upload',
        icon: UploadCloud,
        description: 'Import Excel, CSV, or PDF bordereau files and map columns to IPR standards',
      },
      {
        id: 'bordero-data',
        label: 'Bordereau Records',
        icon: Table2,
        subItems: [
          {
            id: 'fire',
            label: 'Fire Bordereau',
            path: '/form/form-fire',
            description: 'Standardized bordereau records for the Fire line of business',
          },
          {
            id: 'credit',
            label: 'Credit Bordereau',
            path: '/form/form-kredit',
            description: 'Standardized bordereau records for the Credit line of business',
          },
        ],
      },
      {
        id: 'validasi-bordero',
        label: 'Bordereau Validation',
        path: '/validasi-bordero',
        icon: ShieldCheck,
        description: 'Automated treaty audit, discrepancy review, and compliance verification',
      },
      {
        id: 'submission-matrix',
        label: 'Submission Matrix',
        path: '/submission-matrix',
        icon: FileSpreadsheet,
        description: 'Quarterly bordereau submission tracking and cedant compliance status',
      },
      {
        id: 'history',
        label: 'Processing History',
        path: '/history',
        icon: History,
        description: 'Complete audit trail, financial reconciliation, and processing logs',
      },
    ],
  },
  {
    id: 'monitoring',
    title: 'Monitoring',
    items: [
      {
        id: 'soa-missing',
        label: 'Dashboard SOA Missing',
        path: '/soa-missing',
        icon: FileWarning,
        description: 'Monitoring kelengkapan Statement of Account per Cedant dan Detail Treaty',
      },
      {
        id: 'lpc-monitoring',
        label: 'Dashboard LPC',
        path: '/lpc-monitoring',
        icon: FileSpreadsheet,
        description: 'Monitoring Loss Participation Clause dan drill-down Detail Treaty Missing',
      },
    ],
  },
  {
    id: 'master-data',
    title: 'Standards',
    items: [
      {
        id: 'form-ipr',
        label: 'IPR Dictionary',
        path: '/form-ipr',
        icon: BookOpen,
        description: 'Standard 4-quadrant attribute dictionary and cedant template comparison',
      },
    ],
  },
  {
    id: 'administration',
    title: 'Administration',
    items: [
      {
        id: 'users',
        label: 'User Management',
        path: '/users',
        icon: Users,
        roles: ['admin'],
        description: 'Manage operator accounts, roles, and workspace access permissions',
      },
      {
        id: 'guide',
        label: 'User Guide',
        path: '/user-guide',
        icon: HelpCircle,
        description: 'Step-by-step operational documentation and workflow guide',
      },
    ],
  },
];

// Flat helper list for backward compatibility
export const MAIN_NAVIGATION = NAVIGATION_GROUPS.flatMap((g) => g.items);

/**
 * Finds active page metadata based on pathname
 * @param {string} pathname
 * @returns {{ title: string, description?: string, breadcrumb: string }}
 */
export function getPageMeta(pathname) {
  if (!pathname) return { title: 'Treaty Management System', breadcrumb: 'Overview' };

  for (const group of NAVIGATION_GROUPS) {
    for (const item of group.items) {
      if (item.path && (pathname === item.path || pathname.startsWith(item.path + '/'))) {
        return {
          title: item.label,
          description: item.description,
          breadcrumb: `${group.title} / ${item.label}`,
        };
      }
      if (item.subItems) {
        for (const sub of item.subItems) {
          if (sub.path && (pathname === sub.path || pathname.startsWith(sub.path + '/'))) {
            return {
              title: sub.label,
              description: sub.description,
              breadcrumb: `${item.label} / ${sub.label}`,
            };
          }
        }
      }
    }
  }

  return {
    title: 'Treaty Management System',
    breadcrumb: 'Workspace',
  };
}
