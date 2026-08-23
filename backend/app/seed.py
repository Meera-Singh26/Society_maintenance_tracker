import asyncio
import sys
from datetime import datetime, timedelta, timezone

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from sqlalchemy import select
from app.core.database import AsyncSessionLocal, Base, engine
from app.core.security import get_password_hash
from app.models.complaint import Complaint, ComplaintCategory, ComplaintPriority, ComplaintStatus
from app.models.complaint_history import ComplaintStatusHistory
from app.models.notice import Notice
from app.models.setting import Setting
from app.models.user import User, UserRole

async def seed_data():
    print("[*] Starting database seeding for Society Maintenance Tracker...")

    # Create tables if not exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        # 1. System Settings
        setting_stmt = select(Setting).where(Setting.key == "overdue_threshold_days")
        res = await db.execute(setting_stmt)
        if not res.scalar_one_or_none():
            threshold_setting = Setting(
                key="overdue_threshold_days",
                value="3",
                description="Number of days an Open complaint can remain before being marked overdue.",
            )
            db.add(threshold_setting)
            print("  + Created default overdue threshold (3 days)")

        # 2. Admin User
        admin_stmt = select(User).where(User.email == "admin@society.com")
        res = await db.execute(admin_stmt)
        admin = res.scalar_one_or_none()
        if not admin:
            admin = User(
                name="Society Secretary (Admin)",
                email="admin@society.com",
                hashed_password=get_password_hash("AdminPass123!"),
                role=UserRole.ADMIN,
                phone_number="+1-555-0100",
            )
            db.add(admin)
            await db.flush()
            print("  + Created Admin account: admin@society.com (Password: AdminPass123!)")

        # 3. Resident Users
        residents_data = [
            {"name": "Alice Johnson", "email": "alice@society.com", "flat": "A-101", "phone": "+1-555-0101"},
            {"name": "Bob Smith", "email": "bob@society.com", "flat": "B-402", "phone": "+1-555-0102"},
            {"name": "Charlie Davis", "email": "charlie@society.com", "flat": "C-305", "phone": "+1-555-0103"},
        ]

        residents = []
        for r_data in residents_data:
            stmt = select(User).where(User.email == r_data["email"])
            res = await db.execute(stmt)
            resident = res.scalar_one_or_none()
            if not resident:
                resident = User(
                    name=r_data["name"],
                    email=r_data["email"],
                    hashed_password=get_password_hash("ResidentPass123!"),
                    role=UserRole.RESIDENT,
                    flat_number=r_data["flat"],
                    phone_number=r_data["phone"],
                )
                db.add(resident)
                await db.flush()
                print(f"  + Created Resident: {r_data['email']} (Password: ResidentPass123!)")
            residents.append(resident)

        # 4. Sample Complaints
        now = datetime.now(timezone.utc)
        
        # Check existing complaints
        complaint_count_stmt = select(Complaint)
        res = await db.execute(complaint_count_stmt)
        if len(res.scalars().all()) == 0 and len(residents) >= 3:
            # Overdue Open Complaint (Created 5 days ago)
            c1 = Complaint(
                title="Severe Water Leakage in Main Pipe",
                category=ComplaintCategory.PLUMBING,
                description="Water is continuously leaking from the ceiling duct outside Flat A-101. It is dripping onto the corridor floor and causing slipping hazards.",
                status=ComplaintStatus.OPEN,
                priority=ComplaintPriority.HIGH,
                resident_id=residents[0].id,
                created_at=now - timedelta(days=5),
                updated_at=now - timedelta(days=5),
            )
            db.add(c1)
            await db.flush()
            db.add(ComplaintStatusHistory(
                complaint_id=c1.id,
                from_status=None,
                to_status=ComplaintStatus.OPEN,
                actor_id=residents[0].id,
                note="Complaint raised with urgent priority request.",
                created_at=now - timedelta(days=5),
            ))

            # In Progress Complaint
            c2 = Complaint(
                title="Elevator B Jerking and Strange Noise",
                category=ComplaintCategory.ELEVATOR,
                description="Passenger elevator in Tower B makes a loud metallic grinding sound when moving between 3rd and 4th floors.",
                status=ComplaintStatus.IN_PROGRESS,
                priority=ComplaintPriority.HIGH,
                resident_id=residents[1].id,
                created_at=now - timedelta(days=2),
                updated_at=now - timedelta(days=1),
            )
            db.add(c2)
            await db.flush()
            db.add(ComplaintStatusHistory(
                complaint_id=c2.id,
                from_status=None,
                to_status=ComplaintStatus.OPEN,
                actor_id=residents[1].id,
                note="Complaint raised by resident.",
                created_at=now - timedelta(days=2),
            ))
            db.add(ComplaintStatusHistory(
                complaint_id=c2.id,
                from_status=ComplaintStatus.OPEN,
                to_status=ComplaintStatus.IN_PROGRESS,
                actor_id=admin.id,
                note="Technician from Otis Elevator booked for inspection on Tuesday morning.",
                created_at=now - timedelta(days=1),
            ))

            # Resolved Complaint
            c3 = Complaint(
                title="Corridor Light Tube Flickering on 3rd Floor",
                category=ComplaintCategory.ELECTRICAL,
                description="The fluorescent tube outside apartment C-305 is flickering constantly.",
                status=ComplaintStatus.RESOLVED,
                priority=ComplaintPriority.LOW,
                resident_id=residents[2].id,
                created_at=now - timedelta(days=4),
                updated_at=now - timedelta(days=2),
                resolved_at=now - timedelta(days=2),
            )
            db.add(c3)
            await db.flush()
            db.add(ComplaintStatusHistory(
                complaint_id=c3.id,
                from_status=None,
                to_status=ComplaintStatus.OPEN,
                actor_id=residents[2].id,
                note="Complaint raised by resident.",
                created_at=now - timedelta(days=4),
            ))
            db.add(ComplaintStatusHistory(
                complaint_id=c3.id,
                from_status=ComplaintStatus.OPEN,
                to_status=ComplaintStatus.IN_PROGRESS,
                actor_id=admin.id,
                note="Assigned to society electrician Mr. Ramesh.",
                created_at=now - timedelta(days=3),
            ))
            db.add(ComplaintStatusHistory(
                complaint_id=c3.id,
                from_status=ComplaintStatus.IN_PROGRESS,
                to_status=ComplaintStatus.RESOLVED,
                actor_id=admin.id,
                note="Replaced with new 20W LED batten. Tested and verified working.",
                created_at=now - timedelta(days=2),
            ))

            # New Regular Open Complaint
            c4 = Complaint(
                title="Main Gate Security Barrier Remote Not Responding",
                category=ComplaintCategory.SECURITY,
                description="RFID tag reader is slow to detect vehicle tags during peak evening hours.",
                status=ComplaintStatus.OPEN,
                priority=ComplaintPriority.MEDIUM,
                resident_id=residents[0].id,
                created_at=now - timedelta(hours=12),
                updated_at=now - timedelta(hours=12),
            )
            db.add(c4)
            await db.flush()
            db.add(ComplaintStatusHistory(
                complaint_id=c4.id,
                from_status=None,
                to_status=ComplaintStatus.OPEN,
                actor_id=residents[0].id,
                note="Complaint submitted.",
                created_at=now - timedelta(hours=12),
            ))

            print("  + Created sample complaints across categories and lifecycles (including overdue!)")

        # 5. Sample Notices
        notice_count_stmt = select(Notice)
        res = await db.execute(notice_count_stmt)
        if len(res.scalars().all()) == 0 and admin:
            n1 = Notice(
                title="Scheduled Overhead Water Tank Cleaning & Water Supply Suspension",
                body="Please be advised that annual deep cleaning and chlorination of all rooftop overhead water tanks will take place this Thursday from 9:00 AM to 5:00 PM. Water supply to all flats will be suspended during this maintenance window. Please store adequate water for household use in advance.",
                is_important=True,
                posted_by=admin.id,
                created_at=now - timedelta(days=1),
            )
            n2 = Notice(
                title="Clubhouse & Swimming Pool Timings Update",
                body="Starting next month, the swimming pool will remain open from 6:00 AM to 10:00 AM and 5:00 PM to 9:00 PM daily. Please remember that wearing appropriate swimwear is mandatory. Guests must be registered at the security desk.",
                is_important=False,
                posted_by=admin.id,
                created_at=now - timedelta(days=3),
            )
            db.add_all([n1, n2])
            print("  + Created sample notices (including pinned important notice)")

        await db.commit()
        print("[+] Database seeding completed successfully!")

if __name__ == "__main__":
    asyncio.run(seed_data())
