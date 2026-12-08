import { CHART_PALETTE, CHART_UI } from 'src/base/config/brand';
import { Component, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { ChartComponent, ApexNonAxisChartSeries, ApexChart, ApexPlotOptions, ApexResponsive, ApexXAxis, ApexYAxis, ApexDataLabels, ApexTitleSubtitle, ApexFill, NgApexchartsModule } from 'ng-apexcharts';
import { CommonModule } from '@angular/common';

export type ChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  responsive: ApexResponsive[];
  labels: any;
  plotOptions?: ApexPlotOptions;
  colors?: string[];
  dataLabels?: ApexDataLabels;
  xaxis?: ApexXAxis;
  yaxis?: ApexYAxis;
  title?: ApexTitleSubtitle;
  fill?: ApexFill;
};

@Component({
  selector: 'app-chart-wrapper',
  standalone: true,
  imports: [CommonModule, NgApexchartsModule],
  template: `
    <div class="chart-container">
      <apx-chart [series]="chartOptions.series" [chart]="chartOptions.chart" [labels]="chartOptions.labels" 
                 [responsive]="chartOptions.responsive" [plotOptions]="chartOptions.plotOptions"
                 [colors]="chartOptions.colors" [dataLabels]="chartOptions.dataLabels"
                 [xaxis]="chartOptions.xaxis" [yaxis]="chartOptions.yaxis"
                 [title]="chartOptions.title" [fill]="chartOptions.fill">
      </apx-chart>
    </div>
  `,
  styles: [`
    .chart-container {
      background: white;
      border-radius: 10px;
      padding: 20px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
  `]
})
export class ChartWrapperComponent implements OnChanges {
  @Input() data: any[] = [];
  @Input() chartType: 'pie' | 'bar' | 'donut' = 'pie';
  @Input() title: string = '';
  @Input() colors: string[] = [];
  @ViewChild('chart') chart!: ChartComponent;
  public chartOptions!: ChartOptions;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] || changes['chartType'] || changes['title']) {
      this.initChart();
    }
  }

  private initChart(): void {
    if (!this.data || this.data.length === 0) return;

    const labels = this.data.map(item => this.extractLabel(item.key));
    const values = this.data.map(item => item.value);

    const defaultColors = CHART_PALETTE;

    if (this.chartType === 'bar') {
      this.chartOptions = {
        series: [
          {
            name: "Count",
            data: values
          }
        ],
        chart: {
          type: "bar",
          height: 350,
          toolbar: {
            show: true
          }
        },
        colors: this.colors.length > 0 ? this.colors : [CHART_PALETTE[0]],
        plotOptions: {
          bar: {
            borderRadius: 4,
            horizontal: true,
            distributed: true
          }
        },
        dataLabels: {
          enabled: true,
          formatter: function(val: number) {
            return val.toString();
          },
          style: {
            fontSize: '12px',
            colors: [CHART_UI.surface]
          }
        },
        xaxis: {
          categories: labels,
          title: {
            text: 'Count'
          }
        },
        yaxis: {
          title: {
            text: 'Branches'
          }
        },
        title: {
          text: this.title,
          align: 'center',
          style: {
            fontSize: '16px',
            fontWeight: 'bold'
          }
        },
        responsive: [
          {
            breakpoint: 480,
            options: {
              chart: {
                height: 300
              },
              dataLabels: {
                enabled: false
              }
            }
          }
        ],
        labels: labels
      };
    } else {
      this.chartOptions = {
        series: values,
        chart: {
          type: this.chartType,
          height: 350
        },
        colors: this.colors.length > 0 ? this.colors : defaultColors.slice(0, this.data.length),
        labels: labels,
        responsive: [
          {
            breakpoint: 480,
            options: {
              chart: {
                width: 200
              },
              legend: {
                position: "bottom"
              }
            }
          }
        ],
        dataLabels: {
          enabled: true,
          formatter: function(val: number, opts: any) {
            return opts.w.config.series[opts.seriesIndex];
          },
          dropShadow: {
            enabled: true
          }
        },
        title: {
          text: this.title,
          align: 'center',
          style: {
            fontSize: '16px',
            fontWeight: 'bold'
          }
        },
        plotOptions: {
          pie: {
            donut: {
              labels: {
                show: true,
                total: {
                  show: true,
                  label: 'Total',
                  formatter: function(w: any) {
                    return w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0);
                  }
                }
              }
            }
          }
        }
      };
    }
  }

  private extractLabel(fullLabel: string): string {
    // Extract Arabic part (after dash and space) or use full label if no dash
    const parts = fullLabel.split(' - ');
    return parts.length > 1 ? parts[1].trim() : fullLabel;
  }
}