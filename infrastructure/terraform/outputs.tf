output "vpc_id" {
  description = "The ID of the VPC"
  value       = aws_vpc.main.id
}

output "eks_cluster_name" {
  description = "The name of the EKS cluster"
  value       = aws_eks_cluster.main.name
}

output "eks_cluster_endpoint" {
  description = "The endpoint URL for EKS cluster control plane"
  value       = aws_eks_cluster.main.endpoint
}

output "rds_endpoint" {
  description = "The connection endpoint for RDS PostgreSQL database"
  value       = aws_db_instance.postgres.endpoint
}

output "redis_primary_endpoint" {
  description = "The primary connection endpoint for ElastiCache Redis replication group"
  value       = aws_elasticache_replication_group.redis.primary_endpoint_address
}

output "kafka_bootstrap_brokers" {
  description = "Bootstrap brokers string for MSK Kafka cluster connection"
  value       = aws_msk_cluster.kafka.bootstrap_brokers_sasl_iam
}

output "s3_backups_bucket_name" {
  description = "The name of the S3 backups bucket"
  value       = aws_s3_bucket.backups.id
}
