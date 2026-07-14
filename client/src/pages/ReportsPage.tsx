import React, { useState } from 'react';
import {
  BarChart3, Download, FileText, AlertTriangle, Clock,
  CheckSquare, Printer, Mail, Eye, ArrowRight
} from 'lucide-react';
import { reportService } from '../services';
import { Button } from '../components/ui/Button';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const REPORT_TYPES = [
  {
    type: 'compliance_status',
    title: 'Compliance Status Report',
    description: 'Complete overview of all compliance requirements with current status and progress',
    icon: CheckSquare,
    color: 'from-indigo-500 to-indigo-600',
    bg: 'bg-indigo-50 dark:bg-indigo-500/10',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    badge: 'Most Popular',
    badgeColor: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400',
  },
  {
    type: 'pending_compliance',
    title: 'Pending Compliance Report',
    description: 'List of all pending and in-progress compliance items requiring immediate attention',
    icon: Clock,
    color: 'from-amber-500 to-amber-600',
    bg: 'bg-amber-50 dark:bg-amber-500/10',
    iconColor: 'text-amber-600 dark:text-amber-400',
    badge: null,
    badgeColor: '',
  },
  {
    type: 'expiring_documents',
    title: 'Expiring Documents Report',
    description: 'Documents expiring within the next 30 days that need renewal or attention',
    icon: AlertTriangle,
    color: 'from-orange-500 to-red-500',
    bg: 'bg-orange-50 dark:bg-orange-500/10',
    iconColor: 'text-orange-600 dark:text-orange-400',
    badge: null,
    badgeColor: '',
  },
  {
    type: 'audit_summary',
    title: 'Audit Summary Report',
    description: 'Complete audit trail of all compliance activities and document management history',
    icon: FileText,
    color: 'from-emerald-500 to-emerald-600',
    bg: 'bg-emerald-50 dark:bg-emerald-500/10',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    badge: null,
    badgeColor: '',
  },
];

export const ReportsPage = () => {
  const [generating, setGenerating] = useState<string | null>(null);

  const generatePDF = async (type: string, title: string) => {
    setGenerating(type);
    try {
      const { data } = await reportService.generate(type);
      const reportData = data.reportData;

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();

      // Premium header
      doc.setFillColor(79, 70, 229);
      doc.rect(0, 0, pageWidth, 40, 'F');

      // Logo area
      doc.setFillColor(255, 255, 255, 0.2);
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('ComplianceHub', 15, 18);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(title, 15, 28);
      doc.setFontSize(8);
      doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy, HH:mm')}`, pageWidth - 15, 28, { align: 'right' });

      let yPos = 55;

      // Business info
      if (reportData.profile) {
        doc.setTextColor(100, 100, 100);
        doc.setFontSize(9);
        doc.text(`Business: ${reportData.profile.businessName || 'N/A'} | Industry: ${reportData.profile.industry?.replace(/_/g, ' ') || 'N/A'} | State: ${reportData.profile.state || 'N/A'}`, 15, yPos);
        yPos += 12;
      }

      if (type === 'compliance_status' && reportData.stats) {
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Summary Statistics', 15, yPos);
        yPos += 8;

        autoTable(doc, {
          startY: yPos,
          head: [['Metric', 'Count', 'Percentage']],
          body: [
            ['Total Compliances', String(reportData.stats.total), '100%'],
            ['Completed', String(reportData.stats.completed), `${reportData.stats.percentage || 0}%`],
            ['Pending', String(reportData.stats.pending), `${reportData.stats.total ? Math.round((reportData.stats.pending / reportData.stats.total) * 100) : 0}%`],
            ['Overdue', String(reportData.stats.overdue), `${reportData.stats.total ? Math.round((reportData.stats.overdue / reportData.stats.total) * 100) : 0}%`],
          ],
          theme: 'striped',
          headStyles: { fillColor: [79, 70, 229], fontSize: 9 },
          bodyStyles: { fontSize: 9 },
          margin: { left: 15, right: 15 },
        });
        yPos = (doc as any).lastAutoTable.finalY + 15;
      }

      if (reportData.compliances?.length > 0) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Compliance Details', 15, yPos);
        yPos += 8;

        autoTable(doc, {
          startY: yPos,
          head: [['Title', 'Category', 'Status', 'Priority', 'Due Date']],
          body: reportData.compliances.map((c: any) => [
            c.title, c.category || '—', c.status, c.priority,
            c.dueDate ? format(new Date(c.dueDate), 'dd/MM/yyyy') : '—',
          ]),
          theme: 'striped',
          headStyles: { fillColor: [79, 70, 229], fontSize: 8 },
          bodyStyles: { fontSize: 8 },
          margin: { left: 15, right: 15 },
        });
      }

      if (reportData.documents?.length > 0) {
        const finalY = (doc as any).lastAutoTable?.finalY || yPos;
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Documents', 15, finalY + 15);

        autoTable(doc, {
          startY: finalY + 22,
          head: [['Title', 'Category', 'Upload Date', 'Expiry Date']],
          body: reportData.documents.map((d: any) => [
            d.title, d.category?.replace(/_/g, ' ') || '—',
            d.uploadDate ? format(new Date(d.uploadDate), 'dd/MM/yyyy') : '—',
            d.expiryDate ? format(new Date(d.expiryDate), 'dd/MM/yyyy') : '—',
          ]),
          theme: 'striped',
          headStyles: { fillColor: [79, 70, 229], fontSize: 8 },
          bodyStyles: { fontSize: 8 },
          margin: { left: 15, right: 15 },
        });
      }

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(
          `Page ${i} of ${pageCount} | ComplianceHub - MSME Compliance Platform | Confidential`,
          15, doc.internal.pageSize.getHeight() - 10
        );
      }

      doc.save(`${type}_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
      toast.success('Report downloaded successfully');
    } catch {
      toast.error('Failed to generate report');
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="page-title">Reports</h1>
        <p className="page-subtitle">Generate and download professional compliance reports as PDF</p>
      </div>

      {/* Report cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {REPORT_TYPES.map(({ type, title, description, icon: Icon, color, bg, iconColor, badge, badgeColor }) => (
          <div key={type} className="card-hover p-6 relative overflow-hidden">
            {badge && (
              <span className={`absolute top-4 right-4 text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeColor}`}>
                {badge}
              </span>
            )}
            <div className="flex items-start gap-4 mb-5">
              <div className={`w-12 h-12 ${bg} rounded-2xl flex items-center justify-center flex-shrink-0`}>
                <Icon size={22} className={iconColor} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 leading-tight">{title}</h3>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1.5 leading-relaxed">{description}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => generatePDF(type, title)}
                disabled={!!generating}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r ${color} hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-sm`}
              >
                {generating === type ? (
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : <Download size={15} />}
                {generating === type ? 'Generating...' : 'Download PDF'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Info card */}
      <div className="card p-5 bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-500/10 dark:to-violet-500/10 border-indigo-100 dark:border-indigo-500/20">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 bg-indigo-100 dark:bg-indigo-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <BarChart3 size={17} className="text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <p className="text-sm font-bold text-indigo-900 dark:text-indigo-300">About Reports</p>
            <p className="text-xs text-indigo-700 dark:text-indigo-400 mt-1 leading-relaxed">
              Reports are generated in real-time from your current compliance data. All reports include your business profile information, are professionally formatted, and ready for audits or regulatory submissions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
