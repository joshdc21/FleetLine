
import { apiRequest, ApiError } from './API';

export async function getDrivers() {
    try {
        const drivers = await apiRequest('/admin/drivers', {
            method: 'GET',
            authenticated: true
        });

        return drivers;
    } catch (error) {
        throw new ApiError('Failed to fetch drivers', error);
    }
}

export async function getDriverStatistics() {
    try {
        const drivers = await getDrivers();

        const statusCounts = drivers.reduce((acc, driver) => {
            const status = driver.status || 'unknown';

            acc[status] = (acc[status] || 0) + 1;

            return acc;
        }, {});

        return {
            total: drivers.length,
            statusCounts
        };

    } catch (error) {
        throw new ApiError(
            'Failed to calculate driver statistics',
            error
        );
    }
}

export async function createDriver({ name, phoneNumber, username, photo, password }) {
    try {
        const formData = new FormData();

        formData.append('name', name);
        formData.append('phoneNumber', phoneNumber);
        formData.append('username', username);
        formData.append('password', password);

        // Photo is optional
        if (photo) {
            formData.append('photo', photo);
        }

        const response = await apiRequest('/admin/drivers', {
            method: 'POST',
            body: formData,
            authenticated: true
        });

        return response;

    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError('Failed to create driver');
    }
}

export async function patchDriver(driverId, updates) {
    try {
        const { photo, ...fields } = updates;
        let body = fields;

        if (photo) {
            body = new FormData();
            Object.entries(fields).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    body.append(key, String(value));
                }
            });
            body.append('photo', photo);
        }

        const response = await apiRequest(`/admin/drivers/${driverId}`, {
            method: 'PATCH',
            body,
            authenticated: true
        });

        return response;

    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError('Failed to update driver');
    }
}

export async function createLicenseNumber(driverId, licenseNumber, issuingCountry, issueDate, expiryDate, photo) {
    try{
        const formData = new FormData();

        formData.append('number', licenseNumber);
        formData.append('issuingCountry', issuingCountry);
        formData.append('issueDate', issueDate);
        formData.append('expiryDate', expiryDate);

        // Photo is optional
        if (photo) {
            formData.append('photo', photo);
        }

        const response = await apiRequest(`/admin/drivers/${driverId}/license`, {
            method: 'POST',
            body: formData,
            authenticated: true
        });
        return response;
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError('Failed to create license number');
    }
}

export async function deleteDriver(driverId) {
    try {
        const response = await apiRequest(`/admin/drivers/${driverId}`, {
            method: 'DELETE',
            authenticated: true
        });

        return response;
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        throw new ApiError('Failed to delete driver');
    }
}