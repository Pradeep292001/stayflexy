# --- Aurora Global Database Configuration ---

resource "aws_rds_global_cluster" "global_pms" {
  global_cluster_identifier = "${var.project_name}-global-db-${var.environment}"
  engine                    = "aurora-postgresql"
  engine_version            = "15.4"
  database_name             = "smartflexi_global"
}

# Subnet Group for US-East (Primary Region)
resource "aws_db_subnet_group" "aurora_primary" {
  name       = "${var.project_name}-aurora-subnet-primary-${var.environment}"
  subnet_ids = aws_subnet.database[*].id

  tags = {
    Environment = var.environment
  }
}

# Security Group for Aurora in Primary Region
resource "aws_security_group" "aurora_primary" {
  name   = "${var.project_name}-sg-aurora-primary-${var.environment}"
  vpc_id = aws_vpc.main.id

  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = aws_subnet.private[*].cidr_block
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Primary Aurora DB Cluster
resource "aws_rds_cluster" "primary" {
  cluster_identifier        = "${var.project_name}-cluster-primary-${var.environment}"
  engine                    = aws_rds_global_cluster.global_pms.engine
  engine_version            = aws_rds_global_cluster.global_pms.engine_version
  database_name             = aws_rds_global_cluster.global_pms.database_name
  master_username           = "smartflexi_global_admin"
  master_password           = "SmartflexiGlobal123Secure!"
  db_subnet_group_name      = aws_db_subnet_group.aurora_primary.name
  vpc_security_group_ids    = [aws_security_group.aurora_primary.id]
  global_cluster_identifier = aws_rds_global_cluster.global_pms.id
  skip_final_snapshot       = true

  tags = {
    Environment = var.environment
  }
}

# Aurora Primary Instances
resource "aws_rds_cluster_instance" "primary_instances" {
  count              = 2
  identifier         = "${var.project_name}-aurora-instance-primary-${count.index}-${var.environment}"
  cluster_identifier = aws_rds_cluster.primary.id
  instance_class     = "db.r6g.xlarge"
  engine             = aws_rds_cluster.primary.engine
  engine_version     = aws_rds_cluster.primary.engine_version
}
