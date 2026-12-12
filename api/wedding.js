
import { Redis } from '@upstash/redis';
import { randomUUID, timingSafeEqual } from 'node:crypto';

const redis = Redis.fromEnv();

function text(value, maxLength) {
    return String(value || '').trim().slice(0, maxLength);
}

function isAdmin(req) {
    const token = process.env.WEDDING_ADMIN_TOKEN;

    if (!token) return false;

    const actual = Buffer.from(req.headers.authorization || '');
    const expected = Buffer.from(`Bearer ${token}`);

    return actual.length === expected.length
        && timingSafeEqual(actual, expected);
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
        'Content-Type',
        'application/json; charset=utf-8'
    );

    try {
        const { collection, id } = req.query;

        if (!['wishes', 'rsvps'].includes(collection)) {
            return res.status(404).json({
                error: 'API không tồn tại.'
            });
        }

        const key = `wedding:${collection}`;

        // =====================================
        // GET - Lấy danh sách dữ liệu
        // =====================================

        if (req.method === 'GET' && !id) {

            if (collection === 'rsvps' && !isAdmin(req)) {
                return res.status(401).json({
                    error: 'Không có quyền truy cập.'
                });
            }

            const records = await redis.hgetall(key);

            const result = Object.values(records || {})
                .map(item => typeof item === 'string'
                    ? JSON.parse(item)
                    : item
                )
                .sort((a, b) =>
                    (a.createdAt || 0) - (b.createdAt || 0)
                );

            return res.status(200).json(result);
        }

        // =====================================
        // POST - Thêm dữ liệu
        // =====================================

        if (req.method === 'POST' && !id) {
            let body;

            try {
                body = typeof req.body === 'string'
                    ? JSON.parse(req.body)
                    : req.body || {};
            } catch {
                return res.status(400).json({
                    error: 'Dữ liệu không hợp lệ.'
                });
            }

            if (!body || typeof body !== 'object') {
                return res.status(400).json({
                    error: 'Dữ liệu không hợp lệ.'
                });
            }

            const date = text(body.date, 100)
                || new Date().toLocaleString('vi-VN', {
                    timeZone: 'Asia/Ho_Chi_Minh'
                });

            let entry;

            // Gửi lời chúc
            if (collection === 'wishes') {
                entry = {
                    id: randomUUID(),
                    name: text(body.name, 500),
                    message: text(body.message, 10000),
                    date,
                    createdAt: Date.now()
                };

                if (!entry.name || !entry.message) {
                    return res.status(400).json({
                        error: 'Thiếu tên hoặc lời chúc.'
                    });
                }
            }

            // Xác nhận tham dự
            if (collection === 'rsvps') {
                const attending = body.attendance === 'yes';

                entry = {
                    id: randomUUID(),
                    name: text(body.name, 500),
                    attendance: attending ? 'yes' : 'no',
                    side: attending
                        ? text(body.side, 100)
                        : '',
                    guests: attending
                        ? Math.max(
                            1,
                            Number.parseInt(body.guests, 10) || 1
                        )
                        : 0,
                    date,
                    createdAt: Date.now()
                };

                if (!entry.name) {
                    return res.status(400).json({
                        error: 'Thiếu tên người xác nhận.'
                    });
                }
            }

            await redis.hset(key, {
                [entry.id]: entry
            });

            return res.status(201).json(entry);
        }

        // =====================================
        // DELETE - Xóa dữ liệu
        // =====================================

        if (req.method === 'DELETE' && id) {

            if (!isAdmin(req)) {
                return res.status(401).json({
                    error: 'Không có quyền xóa dữ liệu.'
                });
            }

            const removed = await redis.hdel(key, id);

            if (!removed) {
                return res.status(404).json({
                    error: 'Không tìm thấy dữ liệu cần xóa.'
                });
            }

            return res.status(204).end();
        }

        return res.status(405).json({
            error: 'Phương thức không được hỗ trợ.'
        });

    } catch (error) {
        console.error('Wedding API error:', error);

        return res.status(500).json({
            error: 'Có lỗi xảy ra.'
        });
    }
}
