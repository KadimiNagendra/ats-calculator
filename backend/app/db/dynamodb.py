from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import boto3

from app.core.config import get_settings


class ResumeVersionRepository:
    def __init__(self) -> None:
        settings = get_settings()
        self.table_name = settings.dynamodb_resume_table
        self.resource = boto3.resource(
            "dynamodb",
            region_name=settings.dynamodb_region,
            endpoint_url=settings.dynamodb_endpoint_url,
        )
        self.table = self.resource.Table(self.table_name)

    def create_version(
        self,
        *,
        user_id: str,
        resume_text: str,
        analysis_id: str | None,
        label: str,
    ) -> dict[str, Any]:
        now = datetime.now(UTC).isoformat()
        item = {
            "user_id": user_id,
            "version_id": str(uuid4()),
            "analysis_id": analysis_id,
            "label": label,
            "resume_text": resume_text,
            "created_at": now,
        }
        self.table.put_item(Item=item)
        return item

    def list_versions(self, *, user_id: str) -> list[dict[str, Any]]:
        response = self.table.query(
            KeyConditionExpression="user_id = :user_id",
            ExpressionAttributeValues={":user_id": user_id},
            ScanIndexForward=False,
        )
        return response.get("Items", [])
