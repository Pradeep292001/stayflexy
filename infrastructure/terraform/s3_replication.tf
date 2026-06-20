# --- S3 Cross-Region Replication Setup ---

# Secondary Region Provider Configuration (e.g. us-west-2)
provider "aws" {
  alias  = "west"
  region = "us-west-2"
}

# IAM Role for S3 Replication
resource "aws_iam_role" "replication" {
  name = "${var.project_name}-s3-replication-role-${var.environment}"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "s3.amazonaws.com"
        }
      }
    ]
  })
}

resource "aws_iam_policy" "replication" {
  name = "${var.project_name}-s3-replication-policy-${var.environment}"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = [
          "s3:GetReplicationConfiguration",
          "s3:ListBucket"
        ]
        Effect   = "Allow"
        Resource = aws_s3_bucket.backups.arn
      },
      {
        Action = [
          "s3:GetObjectVersionForReplication",
          "s3:GetObjectVersionAcl",
          "s3:GetObjectVersionTagging"
        ]
        Effect   = "Allow"
        Resource = "${aws_s3_bucket.backups.arn}/*"
      },
      {
        Action = [
          "s3:ReplicateObject",
          "s3:ReplicateDelete",
          "s3:ReplicateTags"
        ]
        Effect   = "Allow"
        Resource = "${aws_s3_bucket.backups_west.arn}/*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "replication" {
  role       = aws_iam_role.replication.name
  policy_arn = aws_iam_policy.replication.arn
}

# Destination Bucket in Secondary Region (US-West)
resource "aws_s3_bucket" "backups_west" {
  provider = aws.west
  bucket   = "${var.project_name}-backups-bucket-west-${var.environment}"

  tags = {
    Environment = var.environment
  }
}

resource "aws_s3_bucket_versioning" "backups_west" {
  provider = aws.west
  bucket   = aws_s3_bucket.backups_west.id
  versioning_configuration {
    status = "ENABLED"
  }
}

# Configure Replication on Primary S3 Bucket
resource "aws_s3_bucket_replication_configuration" "replication" {
  # Requires versioning enabled
  depends_on = [
    aws_s3_bucket_versioning.backups,
    aws_s3_bucket_versioning.backups_west
  ]

  role   = aws_iam_role.replication.arn
  bucket = aws_s3_bucket.backups.id

  rule {
    id     = "backup-replication-rule"
    status = "Enabled"

    destination {
      bucket        = aws_s3_bucket.backups_west.arn
      storage_class = "STANDARD"
    }
  }
}
