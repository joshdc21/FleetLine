import { apiRequest, ApiError } from './API';

const USERS_PAGE_SIZE = 100;

export async function getUsers({ page = 1, limit = USERS_PAGE_SIZE } = {}) {
    try {
        const users = await apiRequest(
            `/admin/users?page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
            {
            method: 'GET',
            authenticated: true
            }
        );

        return users;
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        throw new ApiError('Failed to fetch users', error);
    }
}

export async function getUserById(userId) {
    try {
        const user = await apiRequest(`/admin/users/${encodeURIComponent(userId)}`, {
            method: 'GET',
            authenticated: true
        });

        return user;
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        throw new ApiError('Failed to fetch the user');
    }
}

export async function getAllUsers() {
    const allUsers = [];
    const seenIds = new Set();
    let page = 1;
    let total = null;

    while (true) {
        const response = await getUsers({ page, limit: USERS_PAGE_SIZE });
        if (!response || !Array.isArray(response.items)) {
            throw new ApiError('The users API returned an invalid paginated response.', null, 'INVALID_RESPONSE');
        }

        let addedUsers = 0;
        response.items.forEach((user) => {
            const id = user?.id ?? user?.userId;
            if (id === undefined || id === null) {
                throw new ApiError('The users API returned a user without an ID.', null, 'INVALID_RESPONSE');
            }

            const normalizedId = String(id);
            if (!seenIds.has(normalizedId)) {
                seenIds.add(normalizedId);
                allUsers.push(user);
                addedUsers += 1;
            }
        });

        const reportedTotal = Number(response.total);
        if (total === null && Number.isFinite(reportedTotal) && reportedTotal >= 0) {
            total = reportedTotal;
        }

        if (
            response.items.length === 0 ||
            addedUsers === 0 ||
            (total !== null && total > 0 && allUsers.length >= total) ||
            (total === 0 && response.items.length < USERS_PAGE_SIZE) ||
            (total === null && response.items.length < USERS_PAGE_SIZE)
        ) {
            return allUsers;
        }

        page += 1;
    }
}

export async function getUserStatistics() {
    try {
        const users = await getAllUsers();

        const statusCounts = users.reduce((acc, user) => {
            const status = user.status || 'unknown';

            acc[status] = (acc[status] || 0) + 1;

            return acc;
        }, {});

        return {
            total: users.length,
            statusCounts
        };

    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        throw new ApiError(
            'Failed to calculate user statistics',
            error
        );
    }
}

export async function createUser({ name, email, phoneNumber, password }) {
    try {
        const response = await apiRequest('/admin/users', {
            method: 'POST',
            body: {
                name,
                email,
                phoneNumber,
                password
            },
            authenticated: true
        });

        return response;

    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError('Failed to create user');
    }
}

export async function patchUser(userId, updates) {
    try {
        const response = await apiRequest(`/admin/users/${userId}`, {
            method: 'PATCH',
            body: updates,
            authenticated: true
        });

        return response;

    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        throw new ApiError('Failed to update user');
    }
}

export async function deleteUser(userId) {
    try {
        const response = await apiRequest(`/admin/users/${userId}`, {
            method: 'DELETE',
            authenticated: true
        });

        return response;
    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        throw new ApiError('Failed to delete user');
    }
}