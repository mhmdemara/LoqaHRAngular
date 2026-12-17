import { RouterModule } from '@angular/router';
import { chartColors } from 'src/base/config/brand';
import {
  Component,
  Injector,
  OnInit,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import { MaterialModule } from '../../material.module';
import { AppNewCustomersComponent } from 'src/app/components/new-customers/new-customers.component';
import { AppTotalIncomeComponent } from 'src/app/components/total-income/total-income.component';
import { AppDailyActivitiesComponent } from 'src/app/components/daily-activities/daily-activities.component';
import { AppBlogCardsComponent } from 'src/app/components/blog-card/blog-card.component';
import { AppRevenueProductComponent } from 'src/app/components/revenue-product/revenue-product.component';
import { AppRevenueForecastComponent } from 'src/app/components/revenue-forecast/revenue-forecast.component';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { DashboardController } from 'src/base/APIs/DashboardController';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SharedModule } from '../shared/shared.module';
import { ChartWrapperComponent } from './chart-wrapper/chart-wrapper.component';

import {
  ApexNonAxisChartSeries,
  ApexResponsive,
  ApexChart,
  ApexFill,
  ApexDataLabels,
  ApexLegend,
  ChartComponent,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  responsive: ApexResponsive[];
  labels: any;
  fill: ApexFill;
  legend: ApexLegend;
  dataLabels: ApexDataLabels;
  title: ApexTitleSubtitle;
  colors: string[];
};

import { MyTasksComponent } from './my-tasks.component';
import { MyTeamTodayComponent } from './my-team-today.component';

@Component({
  selector: 'app-starter',
  standalone: true,
  imports: [MaterialModule, TranslateModule, SharedModule, RouterModule, ChartComponent, MyTasksComponent, MyTeamTodayComponent],
  templateUrl: './starter.component.html',
  styleUrls: ['./starter.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class StarterComponent extends BaseService implements OnInit {
  // @ViewChild('chart') chart: ChartComponent;
  public branchUserchartOptions: Partial<ChartOptions>;
  public leaveTypechartOptions: Partial<ChartOptions>;
  branchUserChartData: any = null;
  leaveTypeChartData: any = null;
  mainDashboardData: any = null;
  constructor(
    public override injector: Injector,
    private httpService: HttpService,
    private translateService: TranslateService
  ) {
    super(injector);
  }

  ngOnInit(): void {
    this.getAPIs();
  }

  getAPIs() {
    this.getHome();
    this.getDashboardData();
    this.getMainDashboard();
  }

  getHome() {
    // this.spinnerService.show();
    this.httpService.GET(DashboardController.getHomeAPI).subscribe({
      next: (res: any) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.branchUserChartData = res.data?.branchUsersChart ?? [];
          this.getBranchUserChartData();
          this.leaveTypeChartData = res.data?.leaveTypeChart ?? [];
          this.getLeaveTypeChartData();
        } else {
          //this.swalService.alertWithError(res.message ?? '');
        }
        //this.spinnerService.hide();
      },
      error: (error: Error) => {
        // this.swalService.alertWithError();
        // this.spinnerService.hide();
      },
    });
  }

  getDashboardData() {
    // this.spinnerService.show();
    this.httpService.GET(DashboardController.getDashboardData).subscribe({
      next: (res: any) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
        } else {
          //this.swalService.alertWithError(res.message ?? '');
        }
        //this.spinnerService.hide();
      },
      error: (error: Error) => {
        // this.swalService.alertWithError();
        // this.spinnerService.hide();
      },
    });
  }

  getMainDashboard() {
    // this.spinnerService.show();
    this.httpService.GET(DashboardController.getMainDashboard).subscribe({
      next: (res: any) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.mainDashboardData = res.data;
        } else {
          //this.swalService.alertWithError(res.message ?? '');
        }
        //this.spinnerService.hide();
      },
      error: (error: Error) => {
        // this.swalService.alertWithError();
        // this.spinnerService.hide();
      },
    });
  }

  getBranchUserChartData() {
    // Extract series values and labels
    const series = this.branchUserChartData.map((item: any) => item.value);
    const labels = this.branchUserChartData.map((item: any) => {
      // Extract Arabic part from the key, or use full key if no dash
      const parts = item.key.split(' - ');
      return parts.length > 1 ? parts[1].trim() : item.key;
    });

    this.branchUserchartOptions = {
      series: series,
      // title: {
      //   text: this.translateService.instant(
      //     'dashboardHome.branchUsersDist'
      //   ),
      //   align: 'center',
      //   style: {
      //     fontSize: '16px',
      //     fontWeight: 'bold',
      //     color: '#263238',
      //   },
      // },
      colors: this.generateColors(series.length),
      chart: {
        width: 500,
        height: 500,
        type: 'donut',
      },
      dataLabels: {
        enabled: true,
      },
      labels: labels,
      // fill: {
      //   type: 'gradient',
      // },
      legend: {
        formatter: function (val, opts) {
          return val + ' - ' + opts.w.globals.series[opts.seriesIndex];
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 200,
            },
            legend: {
              position: 'bottom',
            },
          },
        },
      ],
    };
  }

  getLeaveTypeChartData() {
    // Extract series values and labels
    const series = this.leaveTypeChartData.map((item: any) => item.value);
    const labels = this.leaveTypeChartData.map((item: any) => {
      // Extract Arabic part from the key, or use full key if no dash
      const parts = item.key.split(' - ');
      return parts.length > 1 ? parts[1].trim() : item.key;
    });

    this.leaveTypechartOptions = {
      series: series,
      colors: this.generateColors(series.length),
      chart: {
        width: 500,
        height: 500,
        type: 'donut',
      },
      dataLabels: {
        enabled: true,
      },
      // title: {
      //   text: this.translateService.instant(
      //     'dashboardHome.leaveTypes'
      //   ),
      //   align: 'center',
      //   style: {
      //     fontSize: '16px',
      //     fontWeight: 'bold',
      //     color: '#263238',
      //   },
      // },
      labels: labels,
      // fill: {
      //   type: 'gradient',
      // },
      legend: {
        formatter: function (val, opts) {
          return val + ' - ' + opts.w.globals.series[opts.seriesIndex];
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 200,
            },
            legend: {
              position: 'bottom',
            },
          },
        },
      ],
    };
  }

  /** brand chart palette (src/base/config/brand.ts) */
  generateColors(count: number): string[] {
    return chartColors(count);
  }
}
