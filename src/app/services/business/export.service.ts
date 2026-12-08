import { Injectable } from '@angular/core';
import { DirectionService } from '../layout/direction.service';
import * as XLSX from 'xlsx';

@Injectable({
  providedIn: 'root',
})
export class ExportService {
  constructor(private directionService: DirectionService) {}

  exportExcel(id: string, fileName: string, sheetName?: string):any {
    let element = document.getElementById(id);
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(element);

    /* Set sheet direction (RTL/LTR) */
    ws['!cols'] = ws['!cols'] || [];

    /* generate workbook and add the worksheet */
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName ?? 'Sheet1');

    // Set workbook view to RTL
    wb.Workbook = wb.Workbook || {};
    wb.Workbook.Views = wb.Workbook.Views || [{}];
    wb.Workbook.Views[0].RTL =
      this.directionService.dir === 'rtl' ? true : false; // Set RTL direction

    /* save to file */
   return XLSX.writeFile(wb, fileName);
  }
}
