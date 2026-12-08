import { apiRequest, ApiError } from './API'

export async function getCars() {
    try {
        const cars = await apiRequest('/admin/cars', {
            method: 'GET',
            authenticated: true
        });

        return cars;
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError('Failed to fetch cars');
    }
}

export async function getCarStatistics() {
    try {
        const cars = await getCars();
        const statusCounts = cars.reduce(
            (acc, car) => {
                const isActive = car.isActive ?? car.is_active;
                const status = isActive === true ? 'TRUE' : 'FALSE';
                acc[status] += 1;
                return acc;
            },
            { TRUE: 0, FALSE: 0 }
        );

        return {
            total: cars.length,
            statusCounts
        };
    } catch (error) {
        throw new ApiError('Failed to calculate car statistics', error);
    }
}

export async function createCar({
    size,
    fuelType,
    transmission,
    photo,
    brand,
    model,
    year,
    licensePlate,
    color,
    seats,
    dailyPrice,
    depositAmount,
}) {
    try {
        const formData = new FormData();

        formData.append('size', size.toLowerCase());
        formData.append('fuelType', fuelType.toLowerCase());
        formData.append('transmission', transmission.toLowerCase());
        formData.append('brand', brand);
        formData.append('model', model);
        formData.append('year', year);
        formData.append('licensePlate', licensePlate);
        formData.append('color', color);
        formData.append('seats', seats);
        formData.append('dailyPrice', dailyPrice);
        formData.append('depositAmount', depositAmount);

        // Photo is optional
        if (photo) {
            formData.append('photo', photo);
        }

        const response = await apiRequest('/admin/cars', {
            method: 'POST',
            body: formData,
            authenticated: true
        });

        return response;

    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError('Failed to create car');
    }
}

export async function patchCar(carId, updates) {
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

        const response = await apiRequest(`/admin/cars/${carId}`, {
            method: 'PATCH',
            body,
            authenticated: true
        });

        return response;

    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError('Failed to update car');
    }
}

export async function deleteCar(carId) {
    try {
        const response = await apiRequest(`/admin/cars/${carId}`, {
            method: 'DELETE',
            authenticated: true
        });

        return response;
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        throw new ApiError('Failed to delete car');
    }
}