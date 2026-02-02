import * as XLSX from 'xlsx';

/**
 * Export shift closure activities to Excel
 * @param {Object} shiftData - Data about the shift closure
 * @param {Array} activities - Array of completed activities
 * @param {Object} inventory - Inventory lookup object
 * @param {Object} vehicles - Vehicles lookup object
 */
export const exportShiftToExcel = (shiftData, activities, inventory, vehicles) => {
    // Prepare data for Excel
    const excelData = activities.map(activity => {
        const vehicle = vehicles[activity.vehicleId] || {};

        // Build materials string
        let materialsDetails = '';
        if (activity.materialsUsed && Object.keys(activity.materialsUsed).length > 0) {
            const materialsList = Object.entries(activity.materialsUsed).map(([matId, qty]) => {
                const material = inventory[matId] || { name: matId, unit: 'un' };
                return `${qty} ${material.unit} ${material.name}`;
            });
            materialsDetails = materialsList.join('; ');
        }

        return {
            'Fecha': new Date(activity.date).toLocaleDateString('es-ES'),
            'Hora Inicio': new Date(activity.startTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
            'Hora Fin': new Date(activity.endTime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
            'Duración (min)': activity.durationMinutes || 0,
            'Tipo de Actividad': activity.activityType || '',
            'Cliente': activity.clientName || '',
            'Contrato': activity.contractId || '',
            'Vehículo': vehicle.name ? `${vehicle.name} (${vehicle.plate})` : activity.vehicleId || 'N/A',
            'Materiales Utilizados': materialsDetails || 'Ninguno',
            'Observaciones': activity.observations || ''
        };
    });

    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    const colWidths = [
        { wch: 12 }, // Fecha
        { wch: 12 }, // Hora Inicio
        { wch: 12 }, // Hora Fin
        { wch: 15 }, // Duración
        { wch: 20 }, // Tipo de Actividad
        { wch: 25 }, // Cliente
        { wch: 15 }, // Contrato
        { wch: 25 }, // Vehículo
        { wch: 40 }, // Materiales Utilizados
        { wch: 30 }  // Observaciones
    ];
    ws['!cols'] = colWidths;

    // Create workbook and add worksheet
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Actividades');

    // Add summary sheet
    const summaryData = [
        { 'Campo': 'Técnico', 'Valor': shiftData.technicianName || 'N/A' },
        { 'Campo': 'Fecha Cierre', 'Valor': new Date(shiftData.closeDate).toLocaleString('es-ES') },
        { 'Campo': 'Total Actividades', 'Valor': activities.length },
        { 'Campo': '', 'Valor': '' },
        { 'Campo': 'Resumen de Materiales', 'Valor': '' }
    ];

    // Add materials summary
    if (shiftData.summary && Object.keys(shiftData.summary).length > 0) {
        Object.entries(shiftData.summary).forEach(([matId, qty]) => {
            const material = inventory[matId] || { name: matId, unit: 'un' };
            summaryData.push({
                'Campo': material.name,
                'Valor': `${qty} ${material.unit}`
            });
        });
    }

    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    wsSummary['!cols'] = [{ wch: 25 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');

    // Generate filename with date and time
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const filename = `Cierre_Turno_${shiftData.technicianName || 'Tecnico'}_${timestamp}.xlsx`;

    // Download file
    XLSX.writeFile(wb, filename);

    return filename;
};

/**
 * Export warehouse inventory to Excel
 * @param {Array} inventory - Array of inventory items
 * @param {Array} requests - Array of all requests (optional)
 */
export const exportInventoryToExcel = (inventory, requests = []) => {
    // Prepare data for Excel
    const excelData = inventory.map(item => ({
        'ID': item.id || '',
        'Nombre': item.name || '',
        'Tipo': item.type === 'consumable' ? 'Consumible' : item.type === 'asset' ? 'Activo' : item.type || '',
        'Stock Actual': item.stock || 0,
        'Unidad': item.unit || 'un',
        'Stock Mínimo': item.minStock || 'N/A',
        'Stock Máximo': item.maxStock || 'N/A',
        'Estado': (item.stock || 0) < (item.minStock || 0) ? 'Bajo Stock' : 'Normal'
    }));

    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(excelData);

    // Set column widths
    const colWidths = [
        { wch: 20 }, // ID
        { wch: 30 }, // Nombre
        { wch: 15 }, // Tipo
        { wch: 15 }, // Stock Actual
        { wch: 10 }, // Unidad
        { wch: 15 }, // Stock Mínimo
        { wch: 15 }, // Stock Máximo
        { wch: 15 }  // Estado
    ];
    ws['!cols'] = colWidths;

    // Create workbook and add worksheet
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventario Bodega');

    // Add summary sheet
    const totalItems = inventory.length;
    const totalConsumables = inventory.filter(i => i.type === 'consumable').length;
    const totalAssets = inventory.filter(i => i.type === 'asset').length;
    const lowStockItems = inventory.filter(i => (i.stock || 0) < (i.minStock || 0)).length;

    const summaryData = [
        { 'Métrica': 'Total de Items', 'Valor': totalItems },
        { 'Métrica': 'Consumibles', 'Valor': totalConsumables },
        { 'Métrica': 'Activos', 'Valor': totalAssets },
        { 'Métrica': 'Items con Bajo Stock', 'Valor': lowStockItems },
        { 'Métrica': 'Fecha de Reporte', 'Valor': new Date().toLocaleString('es-ES') }
    ];

    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    wsSummary['!cols'] = [{ wch: 25 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');

    // Add approved requests sheet
    if (requests && requests.length > 0) {
        const approvedRequests = requests.filter(r => r.status === 'approved');

        if (approvedRequests.length > 0) {
            const requestsData = [];

            approvedRequests.forEach(req => {
                // For each request, create rows for each material
                const materials = Object.entries(req.items);
                materials.forEach(([itemId, qty], index) => {
                    const inventoryItem = inventory.find(inv => inv.id === itemId);
                    const materialName = inventoryItem ? inventoryItem.name : itemId;
                    const unit = inventoryItem ? inventoryItem.unit : 'un';

                    requestsData.push({
                        'Solicitud #': index === 0 ? req.id : '', // Show ID only on first row
                        'Fecha': index === 0 ? new Date(req.date).toLocaleDateString('es-ES') : '',
                        'Solicitante': index === 0 ? req.requesterName || 'N/A' : '',
                        'Vehículo': index === 0 ? req.vehicleName || 'N/A' : '',
                        'Material': materialName,
                        'Cantidad': qty,
                        'Unidad': unit
                    });
                });
            });

            const wsRequests = XLSX.utils.json_to_sheet(requestsData);
            wsRequests['!cols'] = [
                { wch: 12 }, // Solicitud #
                { wch: 12 }, // Fecha
                { wch: 25 }, // Solicitante
                { wch: 25 }, // Vehículo
                { wch: 30 }, // Material
                { wch: 12 }, // Cantidad
                { wch: 10 }  // Unidad
            ];
            XLSX.utils.book_append_sheet(wb, wsRequests, 'Solicitudes Aprobadas');
        }
    }

    // Generate filename with date and time
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const filename = `Inventario_Bodega_${timestamp}.xlsx`;

    // Download file
    XLSX.writeFile(wb, filename);

    return filename;
};
