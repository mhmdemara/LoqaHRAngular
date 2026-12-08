import { REQUEST_STATUS_COLORS } from 'src/base/config/brand';
import { DatePipe } from '@angular/common';
import { Component, Injector, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-request-timeline',
  templateUrl: './request-timeline.component.html',
  styleUrls: ['./request-timeline.component.scss'],
})
export class RequestTimelineComponent extends BaseService implements OnInit {
  workflowSteps: any[] = [
    {
      time: '2025-07-12T09:30:00Z',
      title: 'محمد إبراهيم عمارة',
      description: 'استشاري تقني وظيفي أول في نظام تخطيط الموارد',
      reference: '',
      // tag: '#Finance',
      // icon: '💰',
      icon: 'assets/images/statuses/done.png',
      color: REQUEST_STATUS_COLORS.approved, // done
      status: 'Approved',
    },
    {
      time: '2025-07-13T10:30:00Z',
      title: 'مجد أحمد البريدي',
      description: 'مدير تقنية المعلومات',
      reference: '',
      //tag: '#Sales',
      // icon: '🛒',
      icon: 'assets/images/statuses/pending.png',
      color: REQUEST_STATUS_COLORS.pending, // pending
      status: 'Pending',
    },
    {
      time: '2025-07-13T12:30:00Z',
      title: 'باسم عبد الله ريش الشهراني',
      description: 'كبير أخصائيين الموارد البشرية',
      reference: '',
      // tag: '#Payout',
      // icon: '💳',
      icon: 'assets/images/statuses/rejected.png',
      color: REQUEST_STATUS_COLORS.rejected, // Orange
      status: 'Rejected',
    },
    // {
    //   time: '12:30 PM',
    //   title: 'Log Duplicate Sale',
    //   description: 'Duplicate entry for sale',
    //   reference: '#ML-3467',
    //   tag: '#Audit',
    //   icon: '📄',
    //   color: '#38BDF8' // Light Blue
    // },
    // {
    //   time: '12:30 PM',
    //   title: 'Internal Meeting',
    //   description: 'Project planning with Design & Dev Team',
    //   reference: '',
    //   tag: '#Meeting',
    //   icon: '🧑‍💼',
    //   color: '#EC4899' // Pink
    // },
    // {
    //   time: '12:30 PM',
    //   title: 'Final Payment Confirmation',
    //   description: 'Payment received again from John Doe of $385.90',
    //   reference: '',
    //   tag: '#Finance',
    //   icon: '💸',
    //   color: '#7E5BEF' // Purple again
    // }
  ];

  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private datePipe: DatePipe
  ) {
    super(injector);
  }

  ngOnInit() {}

  isLastStep(step: any): boolean {
    return this.workflowSteps.indexOf(step) === this.workflowSteps.length - 1;
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'Approved':
        return 'assets/images/statuses/done.png';
      case 'Pending':
        return 'assets/images/statuses/pending.png';
      case 'Rejected':
        return 'assets/images/statuses/rejected.png';

      default:
        return '';
    }
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'Approved':
        return REQUEST_STATUS_COLORS.approved;
      case 'Pending':
        return REQUEST_STATUS_COLORS.pending;
      case 'Rejected':
        return REQUEST_STATUS_COLORS.rejected
      default:
        return '';
    }
  }
}
